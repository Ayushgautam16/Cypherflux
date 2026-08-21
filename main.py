from dotenv import load_dotenv
from utils.ffmpeg_setup import configure_ffmpeg
from utils.audio_processor import process_input
from core.transcriber import transcribe_all
from core.summarizer import summarize, generate_title
from core.extractor import extract_action_items, extract_key_decisions, extract_questions
from core.document_generator import generate_requirements_document, generate_solution_design
from core.rag_engine import build_rag_chain, ask_question


load_dotenv()
configure_ffmpeg()

def run_pipeline(
    source: str,
    language: str = "english",
    youtube_cookies_file: str | None = None,
    youtube_cookies_browser: str | None = None,
) -> dict:
    print("starting AI Video Assistant")

    chunks = process_input(
        source,
        youtube_cookies_file=youtube_cookies_file,
        youtube_cookies_browser=youtube_cookies_browser,
    )
    transcript = transcribe_all(chunks,language)
    print(f"raw transcription (first 300 characters ) {transcript[:300]}")

    title = generate_title(transcript)

    summary = summarize(transcript)

    action_item = extract_action_items(transcript)

    decisions = extract_key_decisions(transcript)
    questions = extract_questions(transcript)

    print("Generating requirements document...")
    requirements_doc = generate_requirements_document(
        title=title,
        summary=summary,
        transcript=transcript,
        action_items=action_item,
        decisions=decisions,
        questions=questions,
    )

    print("Generating solution design document...")
    solution_design = generate_solution_design(
        title=title,
        requirements_doc=requirements_doc,
        summary=summary,
        action_items=action_item,
        decisions=decisions,
    )

    rag_chain = None
    try:
        rag_chain = build_rag_chain(transcript)
    except Exception as exc:
        print(f"[WARN] RAG setup skipped during analysis: {exc}")

    return {
        "title": title,
        "transcript": transcript,
        "summary": summary,
        "action_items": action_item,
        "key_decisions": decisions,
        "open_questions": questions,
        "requirements_doc": requirements_doc,
        "solution_design": solution_design,
        "rag_chain": rag_chain,
    }
    

if __name__ == "__main__":
    # CLI entry point
    source = input("Enter YouTube URL or local file path: ").strip()
    language = input("Language (english/hinglish): ").strip() or "english"
    youtube_cookies_file = input("YouTube cookies.txt path (optional): ").strip() or None
    youtube_cookies_browser = input("Browser cookies source (optional: chrome/edge/firefox/brave): ").strip() or None
    result = run_pipeline(source, language, youtube_cookies_file, youtube_cookies_browser)

    print("\n" + "=" * 60)
    print(f"📌 Title: {result['title']}")

    print(f"\n📋 Summary:\n{result['summary']}")
    
    print(f"\n✅ Action Items:\n{result['action_items']}")

    print(f"\n🔑 Key Decisions:\n{result['key_decisions']}")
    print(f"\n❓ Open Questions:\n{result['open_questions']}")
    print("=" * 60)

    # Phase 2 — Chat with your meeting via RAG
    print("\n💬 Chat with your meeting (type 'exit' to quit)\n")
    rag_chain = result["rag_chain"]
    while True:
        question = input("You: ").strip()
        if question.lower() in ["exit", "quit", "q"]:
            print("👋 Goodbye!")
            break
        if not question:
            continue
        answer = ask_question(rag_chain, question)
        print(f"\n🤖 Assistant: {answer}\n")
