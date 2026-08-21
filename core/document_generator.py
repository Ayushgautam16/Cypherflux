import os

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate


def get_llm():
    provider = os.getenv("LLM_PROVIDER", "ollama").lower()
    if provider == "mistral" and os.getenv("MISTRAL_API_KEY"):
        from langchain_mistralai import ChatMistralAI
        return ChatMistralAI(
            model="mistral-small-latest",
            mistral_api_key=os.getenv("MISTRAL_API_KEY"),
            temperature=0.2,
        )

    model_name = os.getenv("OLLAMA_MODEL", "llama3.2:1b")
    os.environ["OLLAMA_NUM_GPU"] = os.getenv("OLLAMA_NUM_GPU", "0")
    try:
        from langchain_ollama import ChatOllama
        return ChatOllama(model=model_name, temperature=0.2, num_gpu=0)
    except Exception:
        from langchain_community.chat_models import ChatOllama
        return ChatOllama(model=model_name, temperature=0.2, num_gpu=0)


def _build_context(
    *,
    title: str,
    summary: str,
    transcript: str,
    action_items: str,
    decisions: str,
    questions: str,
) -> str:
    excerpt = (transcript or "")[:3500]
    return (
        f"Meeting Title: {title or 'Untitled Meeting'}\n\n"
        f"Summary:\n{summary or 'N/A'}\n\n"
        f"Key Decisions:\n{decisions or 'N/A'}\n\n"
        f"Action Items:\n{action_items or 'N/A'}\n\n"
        f"Open Questions:\n{questions or 'N/A'}\n\n"
        f"Transcript Excerpt:\n{excerpt or 'N/A'}"
    )


def _invoke(system_prompt: str, context: str) -> str:
    llm = get_llm()
    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", system_prompt),
            ("human", "{context}"),
        ]
    )
    chain = prompt | llm | StrOutputParser()
    return chain.invoke({"context": context}).replace("**", "").strip()


def generate_requirements_document(
    *,
    title: str,
    summary: str,
    transcript: str,
    action_items: str,
    decisions: str,
    questions: str,
) -> str:
    context = _build_context(
        title=title,
        summary=summary,
        transcript=transcript,
        action_items=action_items,
        decisions=decisions,
        questions=questions,
    )
    return _invoke(
        "You are a senior business analyst. Create a professional Software Requirements Document (SRD) "
        "from the meeting content below.\n\n"
        "Use plain text with clear section headings (no markdown bold with asterisks).\n"
        "Include these sections:\n"
        "1. Document Control (Project Name, Version 1.0, Date, Author: Meeting Analysis)\n"
        "2. Executive Summary\n"
        "3. Project Scope (In Scope / Out of Scope)\n"
        "4. Stakeholders\n"
        "5. Functional Requirements (numbered FR-1, FR-2, ...)\n"
        "6. Non-Functional Requirements (performance, security, usability, compliance)\n"
        "7. User Stories or Use Cases\n"
        "8. Assumptions and Constraints\n"
        "9. Acceptance Criteria\n"
        "10. Open Items / Pending Clarifications\n\n"
        "Be specific and derive requirements only from the meeting content.",
        context,
    )


def generate_solution_design(
    *,
    title: str,
    requirements_doc: str,
    summary: str,
    action_items: str,
    decisions: str,
) -> str:
    context = (
        f"Project / Meeting Title: {title or 'Untitled Meeting'}\n\n"
        f"Requirements Document:\n{requirements_doc or 'N/A'}\n\n"
        f"Summary:\n{summary or 'N/A'}\n\n"
        f"Key Decisions:\n{decisions or 'N/A'}\n\n"
        f"Action Items:\n{action_items or 'N/A'}"
    )
    return _invoke(
        "You are a solution architect. Create a Solution Design Document (SDD) for the project described below.\n\n"
        "Use plain text with clear section headings (no markdown bold with asterisks).\n"
        "Include these sections:\n"
        "1. Document Overview\n"
        "2. Business Context and Goals\n"
        "3. Proposed Solution Summary\n"
        "4. High-Level Architecture (describe components and data flow in text)\n"
        "5. Technology Stack Recommendation\n"
        "6. Module / Component Design\n"
        "7. Data Model Overview\n"
        "8. API / Integration Points\n"
        "9. Security and Compliance Considerations\n"
        "10. Deployment Approach\n"
        "11. Risks and Mitigations\n"
        "12. Implementation Phases and Timeline\n\n"
        "Align the design with the requirements and meeting decisions. "
        "For an AI meeting summarizer project, mention transcription, LLM summarization, task extraction, and RAG where relevant.",
        context,
    )
