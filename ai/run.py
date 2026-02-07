import asyncio
import os
import warnings
from functools import wraps
from typing import Optional

from flask import Flask, request, jsonify
from flask_cors import CORS
from supabase import create_client, Client

from crews.random_phrase_crew.crew import RandomPhraseCrew
from crews.random_phrase_crew.schemas import PhraseOutput

from lib.tracer import traceable

warnings.filterwarnings("ignore", category=SyntaxWarning, module="pysbd")

# Initialize Flask app
app = Flask(__name__)

# Configure CORS - allow requests from localhost frontend
CORS(app, resources={
    r"/api/*": {
        "origins": [
            "http://localhost:5173",  # Vite dev server
            "http://localhost:3000",  # Alternative port
            "http://127.0.0.1:5173",
            "http://127.0.0.1:3000"
        ],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})

# Initialize Supabase client
SUPABASE_URL = os.getenv("SUPABASE_URL", "http://127.0.0.1:54321")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)


def require_auth(f):
    """
    Decorator to require authentication for endpoints.
    Validates the JWT token from the Authorization header.
    """
    @wraps(f)
    async def decorated_function(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return jsonify({"error": "Authorization header is required"}), 401

        # Extract token from "Bearer <token>" format
        try:
            token = auth_header.split(" ")[1] if " " in auth_header else auth_header
        except IndexError:
            return jsonify({"error": "Invalid authorization header format"}), 401

        try:
            # Verify the JWT token with Supabase
            user_response = supabase.auth.get_user(token)
            request.user = user_response.user
        except Exception as e:
            return jsonify({"error": f"Authentication failed: {str(e)}"}), 401

        return await f(*args, **kwargs)

    return decorated_function


async def get_user_context(user_id: str) -> Optional[str]:
    """
    Fetch user context from Supabase.

    Args:
        user_id: The user's UUID

    Returns:
        User context string or None if not found
    """
    try:
        # Fetch user context from the profiles table
        response = supabase.table("profiles").select("context").eq("id", user_id).single().execute()

        if response.data:
            return response.data.get("context", "")
        return None
    except Exception as e:
        print(f"Error fetching user context: {e}")
        return None


async def store_word_selections(user_id: str, word_strings: list[str], user_token: str) -> None:
    """
    Store word selections with letter counts in the database.

    Args:
        user_id: The user's UUID
        word_strings: List of word strings that were selected
        user_token: The user's JWT token for authenticated operations
    """
    try:
        # Create an authenticated Supabase client using the user's JWT token
        auth_supabase: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
        auth_supabase.postgrest.auth(user_token)

        # Fetch word IDs from word strings
        word_records = supabase.table("words").select("id, word").in_("word", word_strings).execute()

        if not word_records.data:
            return

        # Create selection records with letter counts
        selections = []
        for word_record in word_records.data:
            selections.append({
                "user_id": user_id,
                "word_id": word_record["id"],
                "letter_count": len(word_record["word"]),
            })

        # Batch insert using authenticated client (non-blocking, log errors but don't fail main request)
        auth_supabase.table("word_selections").insert(selections).execute()

    except Exception as e:
        print(f"Error storing word selections: {e}")


@traceable
async def generate_random_phrase(words: list[str], user_context: str) -> PhraseOutput:
    """
    Generate a random phrase using the RandomPhraseCrew.

    Args:
        words: List of words to use in the phrase
        user_context: User context to personalize the phrase

    Returns:
        PhraseOutput with phrase and words used
    """
    inputs = {
        'words': jsonify(words).get_data(as_text=True),
        'user_context': jsonify(user_context).get_data(as_text=True)
    }

    result = await RandomPhraseCrew().crew().kickoff_async(inputs=inputs)

    # CrewAI returns a result with a .pydantic attribute containing the Pydantic model
    if hasattr(result, 'pydantic'):
        return result.pydantic

    # Fallback - return a basic PhraseOutput
    return PhraseOutput(phrase=str(result), words=words)


@app.route("/health", methods=["GET"])
async def health():
    """Health check endpoint."""
    return jsonify({"status": "healthy"}), 200


@app.route("/api/random-phrase", methods=["POST"])
@require_auth
async def get_random_phrase():
    """
    Generate a random phrase based on provided words and user context.

    Request body:
        {
            "words": ["word1", "word2", ...]
        }

    Headers:
        Authorization: Bearer <jwt_token>

    Response:
        {
            "phrase": "generated phrase",
            "words_used": ["word1", "word2"]
        }
    """
    try:
        # Get words from request body
        data = request.get_json()

        if not data or "words" not in data:
            return jsonify({"error": "Request body must include 'words' array"}), 400

        words = data.get("words", [])

        if not isinstance(words, list) or len(words) == 0:
            return jsonify({"error": "'words' must be a non-empty array"}), 400

        # Get user context from Supabase
        user_id = request.user.id
        user_context = await get_user_context(user_id)

        # Extract JWT token from Authorization header
        auth_header = request.headers.get("Authorization")
        token = auth_header.split(" ")[1] if " " in auth_header else auth_header

        # Generate the phrase
        result = await generate_random_phrase(words, user_context or "")

        # Store word selections with letter counts
        await store_word_selections(user_id, words, token)

        return jsonify(result.model_dump()), 200

    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500


def aggregate_by_day(selections: list) -> list:
    """Aggregate selections by date and letter count."""
    from collections import defaultdict
    from datetime import datetime

    daily = defaultdict(lambda: defaultdict(int))

    for selection in selections:
        # Parse ISO timestamp and extract date
        date = datetime.fromisoformat(selection["selected_at"].replace('Z', '+00:00')).date().isoformat()
        letter_count = str(selection["letter_count"])
        daily[date][letter_count] += 1

    return [
        {"date": date, "letter_counts": dict(counts)}
        for date, counts in sorted(daily.items())
    ]


def aggregate_totals(selections: list) -> dict:
    """Aggregate total selections by letter count."""
    from collections import defaultdict

    totals = defaultdict(int)
    for selection in selections:
        totals[str(selection["letter_count"])] += 1

    return dict(sorted(totals.items(), key=lambda x: int(x[0])))


@app.route("/api/statistics/letter-count", methods=["GET"])
@require_auth
async def get_letter_count_statistics():
    """
    Get letter count statistics for the authenticated user.

    Query parameters:
        - days: Number of days to include (default: 30, max: 90)
        - global: Include global statistics instead of user-specific (default: false)

    Response:
        {
            "daily_stats": [
                {"date": "2024-01-15", "letter_counts": {"3": 5, "4": 12, "5": 8}},
                ...
            ],
            "total_by_letter_count": {"3": 45, "4": 120, "5": 89}
        }
    """
    try:
        from datetime import datetime, timedelta

        user_id = request.user.id
        days = min(int(request.args.get("days", 30)), 90)  # Cap at 90 days
        is_global = request.args.get("global", "false").lower() == "true"

        # Calculate cutoff date
        cutoff_date = (datetime.utcnow() - timedelta(days=days)).isoformat()

        # Build query
        query = supabase.table("word_selections").select("letter_count, selected_at")

        # Filter by user unless global requested
        if not is_global:
            query = query.eq("user_id", user_id)

        # Filter by date range
        query = query.gte("selected_at", cutoff_date)

        # Execute query
        result = query.execute()

        if not result.data:
            return jsonify({
                "daily_stats": [],
                "total_by_letter_count": {}
            }), 200

        # Aggregate data
        daily_stats = aggregate_by_day(result.data)
        total_stats = aggregate_totals(result.data)

        return jsonify({
            "daily_stats": daily_stats,
            "total_by_letter_count": total_stats
        }), 200

    except Exception as e:
        return jsonify({"error": f"Failed to fetch statistics: {str(e)}"}), 500


if __name__ == "__main__":
    # Run the Flask app
    port = int(os.getenv("PORT", 8000))
    app.run(host="0.0.0.0", port=port, debug=True)
