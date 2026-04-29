import React, { useState } from 'react';
import { FiArrowRight, FiEye, FiEyeOff, FiShield, FiTool } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { renderIcon } from '../components/ui';
import { useToast } from '../contexts/ToastContext';

const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleUsernameChange = (value: string) => {
    setUsername(value);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const user = await login(username, password);
      navigate(user.role === 'cashier' ? '/sales' : user.role === 'inventory_staff' ? '/inventory' : '/admin');
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || err?.message || 'Invalid credentials');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__panel">
        <div className="auth-page__brand">
          <div className="auth-page__badge">SW</div>
          <div>
            <p className="auth-page__eyebrow">StockWise V2</p>
            <h1>Hardware store operations, one secure login away.</h1>
          </div>
        </div>
        <div className="auth-feature">
          {renderIcon(FiTool)}
          <div>
            <strong>Industrial command center</strong>
            <p>Track products, suppliers, purchasing, sales, and reporting from one responsive dashboard.</p>
          </div>
        </div>
        <div className="auth-feature">
          {renderIcon(FiShield)}
          <div>
            <strong>Role-aware access</strong>
            <p>Admin, cashier, and inventory workflows each land in the right workspace after sign-in.</p>
          </div>
        </div>
        <div className="auth-helper">
          <strong>Demo accounts</strong>
          <p>`admin / admin123`, `cashier / cashier123`, `inventory / inventory123`</p>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-card__header">
          <p className="auth-page__eyebrow">Secure Sign In</p>
          <h2>Access your dashboard</h2>
          <p>Enter your credentials to continue into StockWise.</p>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input
            id="username"
            name="username"
            type="text"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            placeholder="Username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
          />
          <div className="password-field">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="icon-button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? renderIcon(FiEyeOff) : renderIcon(FiEye)}
            </button>
          </div>
          <button className="button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing In...' : 'Sign In'}
            {renderIcon(FiArrowRight)}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
