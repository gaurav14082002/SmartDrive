from fastapi import APIRouter  

from controllers.chatbot_controller import (  
    UserMessage,   
    user_chat_message,  
)  

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])  

@router.post("/message")  
def chat_message_route(payload: UserMessage):  
    """Receive user message and print it in the backend terminal."""  
    return user_chat_message(payload)  
