import React from 'react';
import { ChatMessage } from '../types';

interface Props {
  message: ChatMessage;
}

export const ChatMessageBubble: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  
  return (
    <div className={`flex w-full mb-4 ${isUser ? 'justify-start' : 'justify-end'}`}>
      <div 
        className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed flex flex-col gap-2 ${
          isUser 
            ? 'bg-slate-700 text-slate-100 rounded-tr-none' 
            : 'bg-gradient-to-br from-amber-600 to-orange-600 text-white rounded-tl-none shadow-lg shadow-amber-900/20'
        }`}
      >
        {message.image && (
          <div className="rounded-lg overflow-hidden mb-1 border border-white/10">
            <img 
              src={message.image} 
              alt="Uploaded attachment" 
              className="w-full h-auto max-h-48 object-cover"
            />
          </div>
        )}
        <div>{message.text}</div>
      </div>
    </div>
  );
};