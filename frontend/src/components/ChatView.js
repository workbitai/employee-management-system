import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { Send, Paperclip, Hash, Plus, Users, Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

const ChatView = () => {
  const { user } = useAuth();
  const { messages: wsMessages, presenceMap } = useWebSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const [streams, setStreams] = useState([]);
  const [selectedStream, setSelectedStream] = useState(null);
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('General');
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [file, setFile] = useState(null);
  const [showCreateStream, setShowCreateStream] = useState(false);
  const [streamForm, setStreamForm] = useState({ name: '', description: '', type: 'team', members: [] });
  const [allUsers, setAllUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchStreams();
  }, []);

  // Handle URL parameters for notification navigation
  useEffect(() => {
    const streamId = searchParams.get('stream');
    const groupId = searchParams.get('group');
    
    if (streamId && streams.length > 0) {
      const stream = streams.find(s => s.id === streamId);
      if (stream) {
        setSelectedStream(stream);
        // Clear the URL parameter after setting
        setSearchParams({});
      }
    } else if (groupId && streams.length > 0) {
      // For groups, we might need to create or select a group stream
      // For now, just clear the parameter
      setSearchParams({});
    }
  }, [streams, searchParams, setSearchParams]);

  useEffect(() => {
    if (showCreateStream) {
      fetchUsers();
      setSelectedMembers([]);
    }
  }, [showCreateStream]);

  useEffect(() => {
    if (selectedStream) {
      fetchTopics();
      fetchMessages();
    }
  }, [selectedStream, selectedTopic]);

  useEffect(() => {
    if (wsMessages.length > 0 && selectedStream) {
      const latestMessage = wsMessages[wsMessages.length - 1];
      
      // Handle different message types from WebSocket
      if (latestMessage.type === 'stream_message' || latestMessage.type === 'new_message') {
        const msg = latestMessage.message || latestMessage;
        
        // Check if message belongs to current stream and topic
        const isRelevant = (
          msg.stream_id === selectedStream.id &&
          msg.topic === selectedTopic
        );
        
        if (isRelevant) {
          setMessages((prev) => {
            // Avoid duplicates
            const exists = prev.some(m => m.id === msg.id);
            if (exists) return prev;
            return [...prev, msg];
          });
        }
      } else if (latestMessage.stream_id === selectedStream.id) {
        // Fallback for old format
        setMessages((prev) => {
          const exists = prev.some(m => m.id === latestMessage.id);
          if (exists) return prev;
          return [...prev, latestMessage];
        });
      }
    }
  }, [wsMessages, selectedStream, selectedTopic]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchStreams = async () => {
    try {
      const response = await api.get('/api/chat/streams');
      setStreams(response.data);
      
      // Only auto-select first stream if no URL parameter is present
      // The URL parameter handling is done in the useEffect above
      if (response.data.length > 0 && !searchParams.get('stream')) {
        setSelectedStream(response.data[0]);
      }
    } catch (error) {
      toast.error('Failed to fetch streams');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setAllUsers(response.data);
    } catch (error) {
      toast.error('Failed to fetch users');
    }
  };

  const fetchTopics = async () => {
    try {
      const response = await api.get(`/api/chat/messages/${selectedStream.id}/topics`);
      setTopics(response.data);
    } catch (error) {
      console.error('Failed to fetch topics');
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await api.get(`/api/chat/messages`, {
        params: {
          stream_id: selectedStream.id,
          topic: selectedTopic,
        },
      });
      setMessages(response.data);
    } catch (error) {
      toast.error('Failed to fetch messages');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() && !file) return;

    const formData = new FormData();
    formData.append('stream_id', selectedStream.id);
    formData.append('topic', selectedTopic);
    formData.append('message_text', messageText);
    formData.append('mentions', JSON.stringify([]));
    if (file) {
      formData.append('file', file);
    }

    try {
      await api.post('/api/chat/messages', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessageText('');
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      // Don't need to fetch - WebSocket will update in real-time
      // Message will appear automatically via WebSocket
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const handleCreateStream = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/chat/streams', {
        ...streamForm,
        members: selectedMembers,
      });
      toast.success('Stream created successfully');
      setShowCreateStream(false);
      setStreamForm({ name: '', description: '', type: 'team' });
      setSelectedMembers([]);
      fetchStreams();
    } catch (error) {
      toast.error('Failed to create stream');
    }
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await api.put(`/api/chat/messages/${messageId}/react`, { emoji });
    } catch (error) {
      toast.error('Failed to add reaction');
    }
  };

  return (
    <div className="flex h-[calc(100vh-180px)] bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden" data-testid="chat-view">
      {/* Streams Sidebar */}
      <div className="w-64 border-r border-slate-200 dark:border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 dark:text-slate-100">Streams</h3>
            <Dialog open={showCreateStream} onOpenChange={setShowCreateStream}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" data-testid="create-stream-button">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="create-stream-dialog">
                <DialogHeader>
                  <DialogTitle>Create Stream</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateStream} className="space-y-4">
                  <div>
                    <Input
                      placeholder="Stream name"
                      value={streamForm.name}
                      onChange={(e) => setStreamForm({ ...streamForm, name: e.target.value })}
                      required
                      data-testid="stream-name-input"
                    />
                  </div>
                  <div>
                    <Textarea
                      placeholder="Description"
                      value={streamForm.description}
                      onChange={(e) => setStreamForm({ ...streamForm, description: e.target.value })}
                      data-testid="stream-description-input"
                    />
                  </div>
                  <div>
                    <Select
                      value={streamForm.type}
                      onValueChange={(value) => setStreamForm({ ...streamForm, type: value })}
                    >
                      <SelectTrigger data-testid="stream-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="team">Team</SelectItem>
                        <SelectItem value="project">Project</SelectItem>
                        <SelectItem value="department">Department</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Select Members</Label>
                    <ScrollArea className="h-48 border rounded-md p-2 mt-2">
                      {allUsers.map((user) => (
                        <div key={user.id} className="flex items-center space-x-2 py-2">
                          <input
                            type="checkbox"
                            id={`member-${user.id}`}
                            checked={selectedMembers.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedMembers([...selectedMembers, user.id]);
                              } else {
                                setSelectedMembers(selectedMembers.filter(id => id !== user.id));
                              }
                            }}
                            className="rounded border-gray-300"
                          />
                          <label htmlFor={`member-${user.id}`} className="text-sm cursor-pointer flex-1">
                            {user.name} ({user.role})
                          </label>
                        </div>
                      ))}
                    </ScrollArea>
                  </div>
                  <Button type="submit" className="w-full" data-testid="submit-create-stream">
                    Create Stream
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {streams.map((stream) => (
              <button
                key={stream.id}
                onClick={() => {
                  setSelectedStream(stream);
                  setSelectedTopic('General');
                }}
                className={`w-full flex items-center gap-2 p-3 rounded-lg text-left transition-colors ${
                  selectedStream?.id === stream.id
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}
                data-testid={`stream-${stream.id}`}
              >
                <Hash className="h-4 w-4" />
                <span className="text-sm font-medium truncate">{stream.name}</span>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      {selectedStream ? (
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">#{selectedStream.name}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{selectedStream.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                <span className="text-sm text-slate-600 dark:text-slate-300">{selectedStream.members.length} members</span>
              </div>
            </div>

            {/* Topics */}
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {['General', ...topics.map((t) => t._id)].map((topic) => (
                <button
                  key={topic}
                  onClick={() => setSelectedTopic(topic)}
                  className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                    selectedTopic === topic
                      ? 'bg-blue-900 dark:bg-blue-800 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                  }`}
                  data-testid={`topic-${topic}`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id} className="flex gap-3" data-testid={`message-${message.id}`}>
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold flex-shrink-0">
                    {message.sender_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{message.sender_name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 break-words">{message.message_text}</p>
                    {message.attachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {message.attachments.map((attachment, idx) => (
                          <a
                            key={idx}
                            href={`${api.defaults.baseURL}/api/chat/files/${attachment}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600"
                          >
                            <Paperclip className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                            <span className="text-sm text-slate-700 dark:text-slate-300">{attachment}</span>
                          </a>
                        ))}
                      </div>
                    )}
                    {message.reactions.length > 0 && (
                      <div className="flex gap-1 mt-2">
                        {message.reactions.map((reaction, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-full text-xs text-slate-700 dark:text-slate-300"
                          >
                            {reaction.emoji} {reaction.user_name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Message Input */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-700">
            <form onSubmit={handleSendMessage} className="space-y-2">
              {file && (
                <div className="flex items-center gap-2 p-2 bg-slate-100 dark:bg-slate-700 rounded">
                  <Paperclip className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                  <span className="text-sm text-slate-700 dark:text-slate-300">{file.name}</span>
                  <button type="button" onClick={() => setFile(null)} className="ml-auto text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                    ×
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <Textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={`Message #${selectedStream.name}`}
                  className="resize-none"
                  rows={3}
                  data-testid="message-input"
                />
              </div>
              <div className="flex items-center justify-between">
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
                    data-testid="attach-file-button"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                </div>
                <Button type="submit" disabled={!messageText.trim() && !file} data-testid="send-message-button">
                  <Send className="h-4 w-4 mr-2" />
                  Send
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-500 dark:text-slate-400">
          Select a stream to start chatting
        </div>
      )}
    </div>
  );
};

export default ChatView;
