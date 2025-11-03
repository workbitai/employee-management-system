import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { Send, Paperclip, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

const DirectMessagesView = () => {
  const { user } = useAuth();
  const { messages: wsMessages } = useWebSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [file, setFile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    fetchAllUsers();
  }, []);

  // Handle URL parameter for notification navigation
  useEffect(() => {
    const userId = searchParams.get('user');
    
    if (userId && allUsers.length > 0) {
      const userToSelect = allUsers.find(u => u.id === userId);
      if (userToSelect) {
        setSelectedUser({
          user_id: userToSelect.id,
          user_name: userToSelect.name
        });
        // Clear the URL parameter after setting
        setSearchParams({});
      }
    }
  }, [allUsers, searchParams, setSearchParams]);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.user_id);
    }
  }, [selectedUser]);

  // Listen for WebSocket messages in real-time
  useEffect(() => {
    if (wsMessages.length > 0 && selectedUser) {
      const latestMessage = wsMessages[wsMessages.length - 1];
      console.log('💬 DM WebSocket message received:', latestMessage);
      
      // Check if it's a DM message type and relevant to current conversation
      if (latestMessage.type === 'dm_message' || latestMessage.type === 'new_message') {
        const msg = latestMessage.message || latestMessage;
        console.log('📩 Processing DM message:', msg);
        
        // Check if message is between current user and selected user
        const isRelevant = (
          (msg.sender_id === selectedUser.user_id && msg.receiver_id === user.id) ||
          (msg.sender_id === user.id && msg.receiver_id === selectedUser.user_id)
        );
        
        console.log('🔍 Message relevance check:', { 
          isRelevant, 
          msgSender: msg.sender_id, 
          msgReceiver: msg.receiver_id,
          selectedUser: selectedUser.user_id,
          currentUser: user.id 
        });
        
        if (isRelevant) {
          setMessages((prev) => {
            // Avoid duplicates
            const exists = prev.some(m => m.id === msg.id);
            if (exists) {
              console.log('⚠️ Duplicate message, skipping');
              return prev;
            }
            console.log('✅ Adding new message to chat');
            return [...prev, msg];
          });
          
          // Update conversations list
          fetchConversations();
        }
      }
    }
  }, [wsMessages, selectedUser, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const response = await api.get('/api/chat/dm/conversations');
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to fetch conversations');
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setAllUsers(response.data.filter(u => u.id !== user.id));
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const response = await api.get(`/api/chat/dm/${userId}`);
      setMessages(response.data);
    } catch (error) {
      toast.error('Failed to fetch messages');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() && !file) return;
    if (!selectedUser) return;

    const formData = new FormData();
    formData.append('receiver_id', selectedUser.user_id);
    formData.append('message_text', messageText || ''); // Send empty string if no text but has file
    if (file) formData.append('file', file);

    try {
      // Don't set Content-Type - let axios set it automatically with boundary
      await api.post('/api/chat/dm', formData);
      setMessageText('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      // Don't need to fetch - WebSocket will update in real-time
      // fetchMessages(selectedUser.user_id); // Removed - now handled by WebSocket
    } catch (error) {
      console.error('DM Error:', error);
      console.error('Response:', error.response?.data);
      
      // Extract error message from validation errors
      let errorMessage = 'Failed to send message';
      if (error.response?.data?.detail) {
        console.error('Detail:', error.response.data.detail);
        if (Array.isArray(error.response.data.detail)) {
          console.error('First error:', error.response.data.detail[0]);
          console.error('Missing field location:', error.response.data.detail[0]?.loc);
          errorMessage = error.response.data.detail[0]?.loc?.join('.') + ': ' + error.response.data.detail[0]?.msg || 'Validation error';
        } else if (typeof error.response.data.detail === 'string') {
          errorMessage = error.response.data.detail;
        }
      }
      
      console.error('Error message to show:', errorMessage);
      console.error('Form data sent:', { receiver_id: selectedUser?.user_id, message_text: messageText });
      toast.error(errorMessage);
    }
  };

  return (
    <div className="flex h-[calc(100vh-180px)] bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Users Sidebar */}
      <div className="w-80 border-r border-slate-200 dark:border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 mb-3">Direct Messages</h3>
          <Input placeholder="Search users..." className="w-full" />
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2">
            {allUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => setSelectedUser({ user_id: u.id, user_name: u.name })}
                className={`w-full p-3 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-700 ${
                  selectedUser?.user_id === u.id ? 'bg-blue-100 dark:bg-blue-900/30' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{u.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">{u.role.replace('_', ' ')}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      {selectedUser ? (
        <div className="flex-1 flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{selectedUser.user_name}</h2>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((msg) => {
                const isMe = msg.sender_id === user.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md p-3 rounded-lg ${isMe ? 'bg-blue-600 dark:bg-blue-800 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100'}`}>
                      <p>{msg.message_text}</p>
                      {msg.attachments.length > 0 && (
                        <div className="mt-2">
                          {msg.attachments.map((att, idx) => {
                            // Handle both string (old format) and object (new format)
                            const filename = typeof att === 'string' ? att : att.filename || att.original_name;
                            const displayName = typeof att === 'string' ? att : (att.original_name || att.filename);
                            
                            return (
                              <a
                                key={idx}
                                href={`${api.defaults.baseURL}/api/chat/files/${filename}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm underline"
                              >
                                {displayName}
                              </a>
                            );
                          })}
                        </div>
                      )}
                      <div className="text-xs mt-1 opacity-75">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-slate-200 dark:border-slate-700">
            <form onSubmit={handleSendMessage} className="space-y-2">
              {/* File Preview */}
              {file && (
                <div className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
                  <Paperclip className="h-4 w-4 text-blue-600" />
                  <span className="text-sm text-slate-700 dark:text-slate-300 flex-1">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="text-red-500 hover:text-red-700 font-bold"
                  >
                    ×
                  </button>
                </div>
              )}
              
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files[0])}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Input
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1"
                />
                <Button type="submit" disabled={!messageText.trim() && !file}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-500 dark:text-slate-400">
          Select a user to start chatting
        </div>
      )}
    </div>
  );
};

export default DirectMessagesView;
