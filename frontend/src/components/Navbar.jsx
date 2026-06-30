import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, Menu, X, LogOut, Home, Stethoscope, MessageSquare, History } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Check Symptoms', href: '/check', icon: Stethoscope },
    { name: 'AI Chat', href: '/chat', icon: MessageSquare },
    { name: 'History', href: '/history', icon: History },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-[#111116]/80 backdrop-blur-md border-b border-indigo-950/40 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center gap-2 group">
              <div className="bg-indigo-500/10 p-2 rounded-lg border border-indigo-500/20 group-hover:border-indigo-500/40 transition-colors">
                <Activity className="h-6 w-6 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
              </div>
              <span className="text-xl font-bold tracking-wide text-white font-sans bg-gradient-to-r from-indigo-200 to-indigo-400 bg-clip-text text-transparent">
                SymptomSense
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`relative py-2 px-1 flex items-center gap-1.5 text-sm font-medium transition-colors ${
                    active 
                      ? 'text-indigo-400 font-semibold' 
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                  {active && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-full" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right User Info & Logout */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="text-right">
              <p className="text-xs text-gray-500">Welcome,</p>
              <p className="text-sm font-medium text-gray-300">{user?.name || 'User'}</p>
            </div>
            <button
              onClick={logout}
              className="bg-indigo-950/30 hover:bg-indigo-900/40 text-gray-400 hover:text-indigo-300 border border-indigo-950 p-2 rounded-lg transition-colors flex items-center gap-1.5 text-sm"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="sr-only">Logout</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-200 hover:bg-gray-800/50 focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="md:hidden bg-[#111116] border-b border-indigo-950/40 px-2 pt-2 pb-3 space-y-1 sm:px-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-base font-medium transition-colors ${
                  active 
                    ? 'bg-indigo-500/10 text-indigo-400 font-semibold border-l-2 border-indigo-500' 
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/30'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
          
          <div className="border-t border-indigo-950/40 mt-4 pt-4 px-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Logged in as</p>
              <p className="text-sm font-medium text-gray-300">{user?.name || 'User'}</p>
            </div>
            <button
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
