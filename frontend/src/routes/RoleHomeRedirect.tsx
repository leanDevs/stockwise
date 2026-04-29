import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const RoleHomeRedirect: React.FC = () => {
  const { roleHomePath } = useAuth();
  return <Navigate to={roleHomePath} replace />;
};

export default RoleHomeRedirect;
