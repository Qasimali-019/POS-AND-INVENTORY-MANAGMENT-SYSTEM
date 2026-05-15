import React, { useEffect, useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { User, UserUpdatePayload } from '../../types/index';
import { Plus, Edit3, Trash2, Search, Eye, EyeOff, Key, User as UserIcon ,ShieldCheck} from 'lucide-react';
import UserAccountModal from './UserAccountModal';

// Helper for avatar initials

// --- ChangePasswordModal as a separate component ---
interface ChangePasswordModalProps {
  user: User;
  onClose: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ user, onClose }) => {
  const { changePassword } = useData();
  const { currentUser } = useAuth();
const isSelf = currentUser?.id === user.id;
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');

const handleChangePassword = async () => {
  try {
    if (isSelf) {
      await changePassword(user.id, currentPassword, newPassword);
    } else {
      await changePassword(user.id, '', newPassword); // pass empty string for currentPassword
    }
    setMessage('Password updated successfully!');
    setTimeout(() => {
      setMessage('');
      onClose();
    }, 1500);
  } catch {
    setMessage('Failed to update password.');
  }
};
  useEffect(() => {
    setCurrentPassword('');
    setNewPassword('');
    setMessage('');
  }, [user]);


  
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl max-w-md w-full p-8 border-2 border-fuchsia-200">
        <h3 className="text-2xl font-black text-fuchsia-700 mb-6 flex items-center gap-2">
          <Key className="w-6 h-6" />
          Change Password for {user.username}
        </h3>
        <div className="space-y-5">
         {isSelf && (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">
      Current Password
    </label>
    <input
      type="password"
      value={currentPassword}
      onChange={(e) => setCurrentPassword(e.target.value)}
      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-lg"
      placeholder="Enter current password"
      autoComplete="current-password"
    />
  </div>
)}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-lg"
              placeholder="Enter new password"
            />
          </div>
          {message && (
            <div className="text-sm text-red-600">{message}</div>
          )}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={onClose}
              className="px-5 py-2 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
            >
              Cancel
            </button>
          <button
  onClick={handleChangePassword}
  className="px-5 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-xl hover:from-indigo-600 hover:to-blue-600 transition"
  disabled={isSelf ? (!currentPassword || !newPassword) : !newPassword}
>
  Update Password
</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Main UserManagement component ---
const UserManagement: React.FC = () => {
  const { users, addUser, updateUser, deleteUser } = useData();
  const { currentUser } = useAuth();

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'user' as 'admin' | 'user',
    isActive: true
  });

  if (currentUser?.role !== 'admin') {
    return <div className="p-8 text-red-600 font-bold">Access denied. Admins only.</div>;
  }

  const filteredUsers = users.filter(user =>
    (user?.username?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
    (user?.role?.toLowerCase() ?? '').includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingUser) {
      const updateData: UserUpdatePayload = {
        username: formData.username,
        role: formData.role,
        isActive: formData.isActive
      };
      if (formData.password && formData.password.length >= 6) {
        updateData.password = formData.password;
      }
      updateUser(editingUser.id, updateData);
    } else {
      addUser(formData);
    }

    setShowModal(false);
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      role: 'user',
      isActive: true
    });
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: '',
      role: user.role,
      isActive: user.isActive
    });
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      deleteUser(id);
    }
  };

  const toggleActiveStatus = (user: User) => {
    updateUser(user.id, {
      username: user.username,
      role: user.role,
      isActive: !user.isActive,
    });
  };

  const handlePasswordChange = (user: User) => {
    setSelectedUser(user);
    setShowPasswordModal(true);
  };

 return (
  <div className="min-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc] py-10 px-2">
    {/* Sticky Glassy Toolbar */}
    <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-lg rounded-xl shadow-md mb-10 px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
      <h2 className="text-3xl font-black text-[#222] tracking-tight flex items-center gap-3">
        <span  className="text-2xl font-extrabold text-indigo-700 tracking-tight">User Management</span>
      </h2>
      <div className="flex gap-3 w-full sm:w-auto">
        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-300" />
          <input
            type="text"
            placeholder="Search users by name or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoComplete="off" 
            className="w-full pl-10 pr-4 py-2 bg-white/80 text-[#222] rounded-full border border-blue-200 focus:ring-2 focus:ring-blue-200 focus:border-blue-400 shadow transition"
          />
          
        </div>
        {/* Optional: Filter Dropdown */}
        {/* <FilterDropdown filter={filter} setFilter={setFilter} /> */}
        {/* Add User Button */}
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0] text-white px-7 py-2 rounded-full shadow hover:from-[#8f94fb] hover:to-[#4e54c8] transition text-base font-semibold"
        >
          <Plus className="w-5 h-5" />
          Add User
        </button>
      </div>
    </div>
    <div className="flex flex-wrap gap-12 justify-center">
  {[...new Map(filteredUsers.map(u => [u.id, u])).values()].map((user, idx) => {
    // Color palette for border, icon, and text
    const colorSets = [
      {
        border: "border-l-8 border-blue-500",
        icon: "text-blue-500",
        text: "text-blue-600",
        pastel: "bg-blue-50",
      },
      {
        border: "border-l-8 border-yellow-500",
        icon: "text-yellow-500",
        text: "text-yellow-700",
        pastel: "bg-yellow-50",
      },
      {
        border: "border-l-8 border-green-500",
        icon: "text-green-500",
        text: "text-green-700",
        pastel: "bg-green-50",
      },
      {
        border: "border-l-8 border-fuchsia-500",
        icon: "text-fuchsia-500",
        text: "text-fuchsia-700",
        pastel: "bg-fuchsia-50",
      },
      {
        border: "border-l-8 border-indigo-500",
        icon: "text-indigo-500",
        text: "text-indigo-700",
        pastel: "bg-indigo-50",
      },
      {
        border: "border-l-8 border-pink-500",
        icon: "text-pink-500",
        text: "text-pink-700",
        pastel: "bg-pink-50",
      },
    ];
    const color = colorSets[idx % colorSets.length];

    // Choose icon based on role
    const Icon = user.role === 'admin' ? ShieldCheck : UserIcon;

    return (
      <div
        key={user.id}
        className={`
          group relative rounded-2xl bg-white shadow-xl transition-all duration-500 cursor-pointer
          w-[340px] h-[200px] flex flex-col justify-between px-8 py-6 ${color.border}
          hover:${color.pastel} hover:${color.border}
        `}
        style={{ boxShadow: "0 8px 32px 0 rgba(60,60,120,0.10)" }}
      >
        {/* Top right faded icon */}
        <div className={`absolute right-6 top-6 opacity-10 group-hover:opacity-20 transition`}>
          <Icon className={`w-12 h-12 ${color.icon}`} />
        </div>
        {/* Main Content */}
        <div className="flex items-center gap-4">
          {/* Avatar/Icon */}
          <div className={`w-14 h-14 rounded-full bg-white shadow flex items-center justify-center border-2 border-white ${color.icon}`}>
            <Icon className={`w-8 h-8 ${color.icon}`} />
          </div>
          <div>
            <p className={`text-2xl font-extrabold ${color.text} tracking-tight mb-1`}>
              {user.username}
            </p>
            <span className={`uppercase text-xs font-bold tracking-widest ${color.text}`}>
              {user.role}
            </span>
          </div>
        </div>
        {/* Details & Actions (Show on Hover) */}
        <div className={`
          absolute left-0 top-0 w-full h-full flex flex-col items-center justify-center
          ${color.pastel} rounded-2xl shadow-2xl px-8 py-6
          opacity-0 pointer-events-none scale-95
          group-hover:opacity-100 group-hover:pointer-events-auto group-hover:scale-100
          transition-all duration-500 z-10
        `}>
          <div className="flex items-center gap-4 mb-2">
            <div className={`w-14 h-14 rounded-full bg-white shadow flex items-center justify-center border-2 border-white ${color.icon}`}>
              <Icon className={`w-8 h-8 ${color.icon}`} />
            </div>
            <div>
              <p className={`text-2xl font-extrabold ${color.text} tracking-tight mb-1`}>
                {user.username}
              </p>
              <span className={`uppercase text-xs font-bold tracking-widest ${color.text}`}>
                {user.role}
              </span>
            </div>
          </div>
          <div className="flex justify-center gap-2 mb-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
              ${user.role === 'admin'
                ? 'bg-fuchsia-100 text-fuchsia-700'
                : 'bg-blue-100 text-blue-700'}`}>
              {user.role}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
              ${user.isActive
                ? 'bg-green-200 text-green-800'
                : 'bg-red-200 text-red-800'}`}>
              {user.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="flex flex-col gap-1 text-sm text-gray-700 mb-4">
            <span>Created: <span className="font-bold text-gray-900">{new Date(user.createdAt).toLocaleDateString()}</span></span>
            <span>Last Login: <span className="font-bold text-gray-900">{user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</span></span>
          </div>
          <div 
            className="flex items-center justify-center gap-2 mt-auto"
            style={{ gap: '0.5rem' }}
          >
            <button
              onClick={() => toggleActiveStatus(user)}
              className="p-2 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-500 hover:text-indigo-700 transition"
              title={user.isActive ? "Deactivate" : "Activate"}
            >
              {user.isActive ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
            <button
              onClick={() => handleEdit(user)}
              className="p-2 rounded-full bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-500 hover:text-fuchsia-700 transition"
              title="Edit User"
            >
              <Edit3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => handlePasswordChange(user)}
              className="p-2 rounded-full bg-yellow-50 hover:bg-yellow-100 text-yellow-500 hover:text-yellow-700 transition"
              title="Change Password"
            >
              <Key className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewingUser(user)}
              className="p-2 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-500 hover:text-blue-700 transition"
              title="View User Sales History"
            >
              <Eye className="w-5 h-5" />
            </button>
            {user.role !== 'admin' && (
              <button
                onClick={() => handleDelete(user.id)}
                className="p-2 rounded-full bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 transition"
                title="Delete User"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  })}
</div>

        {/* No Users Found Message */}
        {/* Add/Edit User Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl max-w-md w-full p-8 border-2 border-fuchsia-200">
              <h3 className="text-2xl font-black text-fuchsia-700 mb-6 flex items-center gap-2">
                <Plus className="w-6 h-6" />
                {editingUser ? 'Edit User' : 'Add New User'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-lg"
                    placeholder={editingUser ? "Leave blank to keep current password" : ""}
                    required={!editingUser}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'user' })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-lg"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="h-5 w-5 text-indigo-600 focus:ring-indigo-400 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                    Active user
                  </label>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingUser(null);
                      setFormData({
                        username: '',
                        password: '',
                        role: 'user',
                        isActive: true
                      });
                    }}
                    className="px-5 py-2 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gradient-to-r from-fuchsia-500 to-indigo-500 text-white rounded-xl hover:from-fuchsia-600 hover:to-indigo-600 transition"
                  >
                    {editingUser ? 'Update' : 'Add'} User
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Password Change Modal */}
        {showPasswordModal && selectedUser && (
          <ChangePasswordModal
            user={selectedUser}
            onClose={() => {
              setShowPasswordModal(false);
              setSelectedUser(null);
            }}
          />
        )}

        {/* User Sales History Modal */}
        {viewingUser && (
          <UserAccountModal
            user={viewingUser}
            onClose={() => setViewingUser(null)}
          />
        )}
      </div>
   
    
  );
};

export default UserManagement;