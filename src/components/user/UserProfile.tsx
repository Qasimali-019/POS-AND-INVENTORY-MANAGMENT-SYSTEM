import React, { useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { User, Lock, Save, X } from 'lucide-react';
import axios from 'axios';

const UserProfile: React.FC = () => {
  const { currentUserProfile, changePassword } = useData();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('New password must be at least 6 characters long');
      return;
    }

    try {
      if (!currentUserProfile) return;
      await changePassword(
        currentUserProfile.id,
        passwordData.currentPassword,
        passwordData.newPassword
      );
      setSuccess('Password updated successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        setShowPasswordModal(false);
        setSuccess('');
      }, 2000);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error === 'Current password is incorrect'
            ? 'Current password is incorrect'
            : 'Failed to update password'
        );
      } else {
        setError('Failed to update password');
      }
    }
  };

  if (!currentUserProfile) return null;

  return (
    <div className="min-h-screen bg-[#f8fafc] py-10 px-2">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-extrabold text-indigo-700 tracking-tight">Profile</h2>
        <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-xl border border-blue-100 p-8 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row items-center gap-8">
            {/* Avatar and name */}
            <div className="flex flex-col items-center gap-2">
              <div className="bg-gradient-to-br from-purple-400 to-cyan-400 p-5 rounded-full shadow-lg mb-2">
                <User className="w-12 h-12 text-white" />
              </div>
              <div className="text-xl font-bold text-indigo-800">{currentUserProfile.username}</div>
              <div className="text-indigo-400 font-semibold capitalize">{currentUserProfile.role}</div>
            </div>
            {/* Info fields */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Username</label>
                <input
                  type="text"
                  value={currentUserProfile.username}
                  disabled
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50 text-blue-500 font-semibold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Account Created</label>
                <input
                  type="text"
                  value={
                    currentUserProfile.createdAt
                      ? new Date(currentUserProfile.createdAt).toLocaleDateString()
                      : ''
                  }
                  disabled
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50 text-blue-500 font-semibold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Role</label>
                <input
                  type="text"
                  value={currentUserProfile.role}
                  disabled
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50 text-blue-500 font-semibold capitalize"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Status</label>
                <span className={`inline-flex px-4 py-1 text-sm font-bold rounded-full shadow transition ${
                  currentUserProfile.isActive
                    ? 'bg-green-100 text-green-700 animate-pulse'
                    : 'bg-red-100 text-red-700'
                }`}>
                  {currentUserProfile.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-blue-100 my-2" />

          <div className="flex justify-end">
            <button
              onClick={() => setShowPasswordModal(true)}
              className="flex items-center gap-2 px-6 py-2 rounded-full bg-gradient-to-r from-purple-400 to-cyan-400 text-white font-bold shadow hover:opacity-90 transition"
            >
              <Lock className="w-5 h-5" />
              Change Password
            </button>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl max-w-md w-full border-2 border-blue-100 relative animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-blue-100">
              <h3 className="text-xl font-bold text-indigo-800">Change Password</h3>
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setError('');
                  setSuccess('');
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className="p-2 rounded-full bg-blue-50 hover:bg-pink-100 transition"
              >
                <X className="w-5 h-5 text-blue-400" />
              </button>
            </div>
            <form onSubmit={handlePasswordUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-purple-400 focus:border-cyan-400"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-purple-400 focus:border-cyan-400"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-purple-400 focus:border-cyan-400"
                  required
                />
              </div>

              {error && (
                <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="text-green-600 text-sm bg-green-50 p-3 rounded-lg">
                  {success}
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setError('');
                    setSuccess('');
                    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  }}
                  className="px-5 py-2 text-blue-700 bg-blue-50 rounded-full hover:bg-pink-100 transition font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 rounded-full bg-gradient-to-r from-purple-400 to-cyan-400 text-white font-bold shadow hover:opacity-90 transition"
                >
                  <Save className="w-5 h-5" />
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;