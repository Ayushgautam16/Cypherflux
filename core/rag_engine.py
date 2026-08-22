import os

os.environ.setdefault("USE_TF", "0")

os.environ.setdefault("USE_TORCH", "1")

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda, RunnablePassthrough

from core.vector_store import build_vector_store, get_retriever

SYSTEM_PROMPT = """You are an expert meeting assistant. Answer the user's question

based ONLY on the meeting transcript context provided below.

If the answer is not found in the context, say:
"I could not find this information in the meeting transcript."

Always be concise and precise. If quoting someone, mention it clearly.

Context from meeting transcript:
{context}"""


def get_llm():
    provider = os.getenv("LLM_PROVIDER", "ollama").lower()
    
    if provider == "mistral" and os.getenv("MISTRAL_API_KEY"):
        from langchain_mistralai import ChatMistralAI

        return ChatMistralAI(
            model="mistral-small-latest",
            mistral_api_key=os.getenv("MISTRAL_API_KEY"),
            temperature=0.3,
        )

    model_name = os.getenv("OLLAMA_MODEL", "llama3.2:1b")
    os.environ["OLLAMA_NUM_GPU"] = os.getenv("OLLAMA_NUM_GPU", "0")
    try:
        from langchain_ollama import ChatOllama

        return ChatOllama(model=model_name, temperature=0.3, num_gpu=0)
    except Exception:
        from langchain_community.chat_models import ChatOllama

        return ChatOllama(model=model_name, temperature=0.3, num_gpu=0)


def format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)


def build_fallback_rag_chain(transcript: str):
    """Use full transcript directly when vector store is unavailable."""
    llm = get_llm()
    context = (transcript or "")[:12000]
    prompt = ChatPromptTemplate.from_messages(
        [("system", SYSTEM_PROMPT), ("human", "{question}")]
    )
    return (
        RunnableLambda(lambda question: {"context": context, "question": question})
        | prompt
        | llm
        | StrOutputParser()
    )


def build_rag_chain(transcript: str, collection_name: str | None = None):
    if not (transcript or "").strip():
        raise ValueError("Transcript is empty — cannot build RAG chain.")

    try:
        vector_store = build_vector_store(transcript, collection_name=collection_name)
        retriever = get_retriever(vector_store, k=4)
        llm = get_llm()
        prompt = ChatPromptTemplate.from_messages(
            [("system", SYSTEM_PROMPT), ("human", "{question}")]
        )
        return (
            {
                "context": retriever | RunnableLambda(format_docs),
                "question": RunnablePassthrough(),
            }
            | prompt
            | llm
            | StrOutputParser()
        )
    except Exception as exc:
        print(f"[WARN] Vector store RAG failed ({exc}). Using transcript fallback.")
        return build_fallback_rag_chain(transcript)


def ask_question(rag_chain, question: str) -> str:
    print(f"Question : {question}")
    answer = rag_chain.invoke(question)
    print(f"answer :{answer}")
    return answer
