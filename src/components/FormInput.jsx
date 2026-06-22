import React from 'react';

function FormInput({ label, name, type = 'text', value, onChange, placeholder, required = false, ...props }) {
  return (
    <div className="mb-3">
      {label && <label className="form-label small text-muted fw-bold">{label}</label>}
      <input
        type={type}
        name={name}
        className="form-control shadow-sm border-2"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        {...props}
      />
    </div>
  );
}

export default FormInput;
