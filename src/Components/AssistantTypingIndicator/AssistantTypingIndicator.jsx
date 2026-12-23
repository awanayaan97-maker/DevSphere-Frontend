
import './AssistantTypingIndicator.css'

export default function AssistantTypingIndicator() {
    return (
        <div className="assistant-thinking">
            <div className="assistant-thinking-text">
                <span className="assistant-thinking-title">
                    Thinking
                </span>

                <span className="assistant-thinking-dots">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                </span>
            </div>
        </div>
    );
}
