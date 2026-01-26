'use client';

import { useState } from 'react';
import { 
  User, 
  CreditCard, 
  Bell, 
  Shield, 
  Key, 
  Save, 
  LogOut,
  CheckCircle,
  Eye,
  EyeOff
} from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('api');
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // Mock initial state (this would come from env/db)
  const [settings, setSettings] = useState({
    googleKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || 'AIzaSy********************',
    openaiKey: 'sk-proj-********************',
    maxSearchResults: 100,
    emailNotifications: true,
    autoEnrich: true,
  });

  const handleSave = () => {
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 1000);
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Settings</h1>
      <p className="text-muted-foreground mb-8">Manage your account preferences and API configurations.</p>

      <div className="grid md:grid-cols-4 gap-8">
        {/* Sidebar Nav */}
        <nav className="space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-sm font-medium ${
                  activeTab === tab.id
                    ? 'bg-secondary text-white shadow-lg shadow-blue-500/20'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Content Area */}
        <div className="md:col-span-3 space-y-6">
          
          {/* API Keys Section (Default Active) */}
          {activeTab === 'api' && (
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Key className="w-5 h-5 text-primary" />
                API Configuration
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Connect your external services to enable search and enrichment features.
              </p>

              <div className="space-y-6">
                {/* Google Maps Key */}
                <div>
                  <label className="block text-sm font-medium mb-2">Google Places API Key</label>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={settings.googleKey}
                      onChange={(e) => setSettings({ ...settings, googleKey: e.target.value })}
                      className="w-full px-4 py-3 bg-muted/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary pr-12 font-mono text-sm"
                      placeholder="AIzaSy..."
                    />
                    <button 
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Required for location search. <a href="#" className="text-secondary hover:underline">Get a key here</a>.
                  </p>
                </div>

                {/* OpenAI Key */}
                <div>
                  <label className="block text-sm font-medium mb-2">OpenAI API Key (Optional)</label>
                  <div className="relative">
                    <input
                      type="password"
                      value={settings.openaiKey}
                      onChange={(e) => setSettings({ ...settings, openaiKey: e.target.value })}
                      className="w-full px-4 py-3 bg-muted/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                      placeholder="sk-proj-..."
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Used for AI contact enrichment and lead scoring.
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-border flex justify-end">
                <button 
                  onClick={handleSave}
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    'Saving...'
                  ) : saved ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Saved!
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Profile Placeholder */}
          {activeTab === 'profile' && (
             <div className="bg-card border border-border rounded-2xl p-6 text-center py-12">
               <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
               <h3 className="text-lg font-medium">Profile Settings</h3>
               <p className="text-muted-foreground mb-6">Manage your personal information.</p>
               <button className="text-secondary hover:underline text-sm">Update Password</button>
             </div>
          )}

          {/* Billing Placeholder */}
          {activeTab === 'billing' && (
             <div className="bg-card border border-border rounded-2xl p-6 text-center py-12">
               <CreditCard className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
               <h3 className="text-lg font-medium">Billing & Plans</h3>
               <p className="text-muted-foreground mb-6">Current Plan: <strong>Pro</strong> ($49/mo)</p>
               <button className="px-4 py-2 bg-secondary/10 text-secondary rounded-lg font-medium">Manage Subscription</button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
