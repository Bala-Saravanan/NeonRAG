import ollama

MODEL = "llama3.2:3b"

def chat(question: str, context: str, history: str):
    prompt = f"""
        You are a helpful assistant
        
        Answer only from the context provided 
        
        Context: {context}
        
        Question: {question}
        
        History: {history}
    """

    response = ollama.chat(
        model=MODEL,
        messages=[{
            "role": "user",
            "content": prompt
        }]
    )

    return response["message"]["content"]


def chat_stream(question: str, context: str, history: str):
    prompt = f"""
        You are a helpful assistant
        
        Answer only from the context provided 
        
        Context: {context}
        
        Question: {question}
        
        History: {history}
    """

    stream = ollama.chat(
        model=MODEL,
        messages=[{
            "role": "user",
            "content": prompt
        }],
        stream=True,
    )

    for chunk in stream:
        content = chunk.get("message", {}).get("content", "")
        if content:
            yield content