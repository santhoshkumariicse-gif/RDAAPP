import React from 'react';

/**
 * Focused, robust, and reusable Button component.
 * Adaptive to different styles and loading states.
 */
export const Button = ({ 
  children, 
  onClick, 
  type = 'button', 
  variant = 'primary', 
  isLoading = false, 
  disabled = false, 
  className = '',
  ...props 
}) => {
  const baseStyles = "px-4 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-red-700 hover:bg-red-800 text-white shadow-lg shadow-red-900/20",
    secondary: "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700",
    outline: "bg-transparent border-2 border-red-700 text-red-700 hover:bg-red-700 hover:text-white",
    ghost: "bg-transparent hover:bg-white/5 text-slate-300"
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : children}
    </button>
  );
};

/**
 * Shared modal wrapper for consistent look & feel.
 */
export const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-md' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-espresso-500/40 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div 
        style={{ 
          background: 'rgba(12,0,5,0.88)', 
          border: '1px solid rgba(255,60,80,0.25)', 
          backdropFilter: 'blur(18px)', 
          WebkitBackdropFilter: 'blur(18px)' 
        }} 
        className={`rounded-2xl p-8 w-full ${maxWidth}`}
      >
        {title && <h2 className="text-xl font-extrabold mb-1 text-center" style={{ color: '#ffd0d8' }}>{title}</h2>}
        {children}
        <button
          onClick={onClose}
          className="mt-4 w-full text-sm hover:opacity-80" 
          style={{ color: 'rgba(255,220,228,0.75)' }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

/**
 * Understandable and lightweight Input component.
 */
export const Input = ({ label, error, className = '', ...props }) => {
  return (
    <div className={`space-y-1 ${className}`}>
      {label && <label className="block text-sm font-medium text-slate-400">{label}</label>}
      <input
        className={`w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-600/50 focus:border-red-600 transition-all ${error ? 'border-red-500' : ''}`}
        {...props}
      />
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
};

