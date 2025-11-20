import React, { useRef } from 'react';
import { Button } from './Button';

interface Props {
  onImageSelected: (base64: string) => void;
  label: string;
  compact?: boolean;
}

export const ImageUploader: React.FC<Props> = ({ onImageSelected, label, compact = false }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          onImageSelected(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-full">
      <input 
        type="file" 
        ref={inputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />
      <div 
        onClick={() => inputRef.current?.click()}
        className={`
          cursor-pointer border-2 border-dashed border-slate-700 rounded-2xl 
          flex flex-col items-center justify-center text-center hover:border-amber-500/50 hover:bg-slate-800/50 transition-all group
          ${compact ? 'p-4 min-h-[100px]' : 'p-8 min-h-[200px]'}
        `}
      >
        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400 group-hover:text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-slate-400 text-sm font-medium group-hover:text-slate-200">{label}</p>
      </div>
    </div>
  );
};
