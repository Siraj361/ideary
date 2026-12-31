import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, User, Lock, Bell, Shield, LogOut, Check } from 'lucide-react';
import { AuthState, NotificationSettings, PrivacySettings, User as UserType } from '../types/index';
import { apiService } from '../services/api';
import { getImageUrl } from '../utils/imageUrl'; // ✅ FIX


interface SettingsProps {
  auth: AuthState;
  onUserUpdate: (user: UserType) => void;
  onLogout: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ auth, onUserUpdate, onLogout }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'profile' | 'privacy' | 'notifications' | 'security'>(
    searchParams.get('tab') === 'privacy' ? 'privacy' : 'profile'
  );
  const [saveMessage, setSaveMessage] = useState('');
  const [formData, setFormData] = useState({
    username: auth.user?.username || '',
    email: auth.user?.email || '',
    country: auth.user?.country || '',
    state: auth.user?.state || '',
    city: auth.user?.city || '',
    phone: auth.user?.phone || '',
    bio: auth.user?.bio || '',
    avatar: auth.user?.avatar || '',
    coverImage: auth.user?.cover_photo || '',
  });

  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    publicProfile: true,
    showEmail: false,
    showPhone: false,
    allowMessages: true,
  });

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    newFollowers: true,
    postLikes: true,
    comments: true,
    emailNotifications: false,
  });

  useEffect(() => {
    if (auth.user?.id) {
      apiService.getUser(auth.user.id)
        .then(user => {
          if (user?.privacy_settings) setPrivacySettings(prev => ({ ...prev, ...user.privacy_settings }));
          if (user?.notification_settings) setNotificationSettings(prev => ({ ...prev, ...user.notification_settings }));
        })
        .catch(error => console.error('Settings load error:', error));
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'avatar' | 'coverImage') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [fieldName]: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrivacyChange = (key: keyof typeof privacySettings) => {
    setPrivacySettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNotificationChange = (key: keyof typeof notificationSettings) => {
    setNotificationSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveProfile = async () => {
    try {
      if (auth.user) {
        const updatedUser = await apiService.updateUser(auth.user.id, formData);
        onUserUpdate(updatedUser);
        setSaveMessage('✓ Profile updated successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      }
    } catch (error) {
      console.error(error);
      setSaveMessage('Error saving profile');
    }
  };

  const handleSavePrivacy = async () => {
    try {
      if (!auth.user) return;
      onUserUpdate(await apiService.updateUser(auth.user.id, { privacy_settings: privacySettings }));
      setSaveMessage('✓ Privacy settings saved!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      setSaveMessage('Error saving privacy settings');
    }
  };

  const handleSaveNotifications = async () => {
    try {
      if (!auth.user) return;
      // Server par save, taake wahan se notifications ruk saken
      await apiService.updateUser(auth.user.id, { notification_settings: notificationSettings });
      setSaveMessage('✓ Notification settings saved!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      setSaveMessage('Error saving notification settings');
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      onLogout();
      navigate('/');
    }
  };

  const settingsTabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'privacy', label: 'Privacy', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-400 hover:text-white mb-8"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <div className="card p-4 space-y-2">
            <h2 className="text-lg font-bold px-4 py-2">Settings</h2>
            {settingsTabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-400 hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <div className="border-t border-gray-800 my-4" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-900/20 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          {/* Success Message */}
          {saveMessage && (
            <div className="mb-6 p-4 bg-green-900/30 border border-green-700 rounded-lg flex items-center gap-2 text-green-200">
              <Check className="w-5 h-5" />
              {saveMessage}
            </div>
          )}

          {/* Profile Settings */}
          {activeTab === 'profile' && (
            <div className="card p-8 space-y-6">
              <h3 className="text-2xl font-bold">Profile Settings</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Bio</label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows={4}
                  maxLength={300}
                  placeholder="Tell people about yourself (optional)"
                  className="input-field"
                />
                <p className="text-xs text-gray-500 mt-1 text-right">{formData.bio.length}/300</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Profile Picture</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'avatar')}
                  className="input-field"
                />
                {formData.avatar && (
                  <div className="mt-4">
                    <img
                      src={getImageUrl(formData.avatar)}
                      alt="Avatar preview"
                      className="w-16 h-16 rounded-full"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Cover Picture</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'coverImage')}
                  className="input-field"
                />
                {formData.coverImage && (
                  <div className="mt-4">
                    <p className="text-xs text-gray-400 mb-2">Preview:</p>
                    <img
                      src={getImageUrl(formData.coverImage)}
                      alt="Cover preview"
                      className="w-full h-40 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>

              <button onClick={handleSaveProfile} className="btn-primary">
                Save Changes
              </button>
            </div>
          )}

          {/* Privacy Settings */}
          {activeTab === 'privacy' && (
            <div className="card p-8 space-y-6">
              <h3 className="text-2xl font-bold">Privacy Settings</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Public Profile</p>
                    <p className="text-sm text-gray-400">Allow others to find and view your profile</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={privacySettings.publicProfile}
                    onChange={() => handlePrivacyChange('publicProfile')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Show Email</p>
                    <p className="text-sm text-gray-400">Show your email to others on your profile</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={privacySettings.showEmail}
                    onChange={() => handlePrivacyChange('showEmail')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Show Phone</p>
                    <p className="text-sm text-gray-400">Show your phone number to others on your profile</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={privacySettings.showPhone}
                    onChange={() => handlePrivacyChange('showPhone')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Allow Messages</p>
                    <p className="text-sm text-gray-400">Allow anyone to send you messages</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={privacySettings.allowMessages}
                    onChange={() => handlePrivacyChange('allowMessages')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>
              </div>

              <button onClick={handleSavePrivacy} className="btn-primary">Save Privacy Settings</button>
            </div>
          )}

          {/* Notification Settings */}
          {activeTab === 'notifications' && (
            <div className="card p-8 space-y-6">
              <h3 className="text-2xl font-bold">Notification Settings</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">New Followers</p>
                    <p className="text-sm text-gray-400">Get notified when someone follows you</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.newFollowers}
                    onChange={() => handleNotificationChange('newFollowers')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Post Likes</p>
                    <p className="text-sm text-gray-400">Get notified when someone likes your post</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.postLikes}
                    onChange={() => handleNotificationChange('postLikes')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Comments</p>
                    <p className="text-sm text-gray-400">Get notified when someone comments on your post</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.comments}
                    onChange={() => handleNotificationChange('comments')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-gray-400">Receive notifications via email</p>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.emailNotifications}
                    onChange={() => handleNotificationChange('emailNotifications')}
                    className="w-5 h-5 cursor-pointer"
                  />
                </div>
              </div>

              <button onClick={handleSaveNotifications} className="btn-primary">Save Notification Settings</button>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className="card p-8 space-y-6">
              <h3 className="text-2xl font-bold">Security Settings</h3>
              
              <div className="space-y-6">
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="font-medium mb-2">Change Password</p>
                  <p className="text-sm text-gray-400 mb-4">Update your password regularly to keep your account secure</p>
                  <button className="btn-secondary">Change Password</button>
                </div>

                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="font-medium mb-2">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-400 mb-4">Add an extra layer of security to your account</p>
                  <button className="btn-secondary">Enable 2FA</button>
                </div>

                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="font-medium mb-2">Active Sessions</p>
                  <p className="text-sm text-gray-400 mb-4">Manage your active login sessions</p>
                  <button className="btn-secondary">View Sessions</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

