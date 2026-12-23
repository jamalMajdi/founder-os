import React, { createContext, useContext, useState, useCallback } from 'react';
import Modal from './Modal';

const ConfirmContext = createContext(null);

const DEFAULTS = {
  title: 'تأكيد',
  message: '',
  confirmLabel: 'تأكيد',
  cancelLabel: 'إلغاء',
  danger: false,
};

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setRequest({ ...DEFAULTS, ...options, resolve });
    });
  }, []);

  const settle = (value) => {
    if (request && request.resolve) request.resolve(value);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        isOpen={!!request}
        onClose={() => settle(false)}
        title={request?.title || DEFAULTS.title}
      >
        {request && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-wrap">
              {request.message}
            </p>
            <div className="flex gap-2 justify-end">
              <button className="btn btn-secondary" onClick={() => settle(false)} autoFocus>
                {request.cancelLabel}
              </button>
              <button
                className={`btn ${request.danger ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => settle(true)}
              >
                {request.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
};
