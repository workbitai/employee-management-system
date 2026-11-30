import React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { Send, Paperclip, Search, Reply, Forward, X, Check, CheckCheck, Smile, Hash, Plus, Users, Trash2, UserPlus, UserMinus, Download, Maximize2, Delete, Copy, ChevronsDown, ReplyAll } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import EmojiPicker from 'emoji-picker-react';
import { toISTTimeString, getCurrentISTDate } from '../utils/timezone';

const DirectMessagesView = () => {
  const { user } = useAuth();
  const { messages: wsMessages, sendMessage: sendWebSocketMessage, ws } = useWebSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab state: 'direct' or 'groups'
  // const [activeTab, setActiveTab] = useState('direct');

  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(urlTab === 'groups' ? 'groups' : 'direct');

  // Direct Messages state
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);

  // Groups state
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('General');

  // Shared message state
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [files, setFiles] = useState([]); // Changed to array for multiple files
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false); // Prevent multiple sends
  const [replyingTo, setReplyingTo] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({}); // Track unread count per user
  const [showEmojiPicker, setShowEmojiPicker] = useState(false); // Emoji picker state
  const [reactingToMessage, setReactingToMessage] = useState(null); // Message being reacted to
  const [pendingScrollMessageId, setPendingScrollMessageId] = useState(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Group management state
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: '', description: '', type: 'team', members: [] });
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [showGroupManageDialog, setShowGroupManageDialog] = useState(false);

  // Image viewer state
  const [selectedImage, setSelectedImage] = useState(null);
  const [showForwardImageDialog, setShowForwardImageDialog] = useState(false);
  const [forwardingImageMessage, setForwardingImageMessage] = useState(null);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const scrollViewportRef = useRef(null);
  const dropZoneRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [typingUsers, setTypingUsers] = useState({}); // { stream_id: [user_ids] } or { user_id: true } for DM
  const [userLastSeen, setUserLastSeen] = useState({}); // { user_id: timestamp }

  const [selectedMessages, setSelectedMessages] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  const toISTTimeString = (timestamp) => {
    if (!timestamp) return '-';

    return new Date(timestamp).toLocaleTimeString('en-US', { // en-US standard format deta hai
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    }).toLowerCase(); // Taaki "PM" ki jagah "pm" aaye
  };
  useEffect(() => {
    const groupIdFromUrl = searchParams.get('group') || searchParams.get('stream');
    const userIdFromUrl = searchParams.get('user');
    const msgId = searchParams.get('msg');

    if (groupIdFromUrl && groups.length > 0) {
      const groupToSelect = groups.find(g => g.id === groupIdFromUrl);
      if (groupToSelect) {
        setActiveTab('groups');
        setSelectedGroup(groupToSelect);
        setSelectedUser(null);
        setSelectedTopic('General'); // default topic

        // Optional: message scroll karna hai to
        if (msgId) {
          setPendingScrollMessageId(msgId);
        }

        // Clean URL after processing
        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.delete('group');
          next.delete('stream');
          next.delete('msg');
          return next;
        });
      }
    }

    // DM wala logic (already tha)
    else if (userIdFromUrl && allUsers.length > 0) {
      const userToSelect = allUsers.find(u => u.id === userIdFromUrl);
      if (userToSelect) {
        setActiveTab('direct');
        setSelectedUser({
          user_id: userToSelect.id,
          user_name: userToSelect.name || userToSelect.nickname || 'User'
        });
        setSelectedGroup(null);

        if (msgId) {
          setPendingScrollMessageId(msgId);
        }

        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.delete('user');
          next.delete('msg');
          return next;
        });
      }
    }
  }, [searchParams, groups, allUsers, setSearchParams]);
  const toggleSelection = (msgId) => {
    if (selectedMessages.includes(msgId)) {
      const next = selectedMessages.filter(id => id !== msgId);
      setSelectedMessages(next);
      if (next.length === 0) setIsSelectionMode(false);
    } else {
      setSelectedMessages([...selectedMessages, msgId]);
      setIsSelectionMode(true);
    }
  };
  const handleBulkDelete = async () => {
    try {
      await api.delete('/api/chat/dm/delete', {
        data: { message_ids: selectedMessages } // selectedMessages aapki wo array hai jo abhi banayi thi
      });
      // Delete hone ke baad state update karein
      setMessages(messages.filter(m => !selectedMessages.includes(m.id)));
      setIsSelectionMode(false);
      setSelectedMessages([]);
    } catch (error) {
      console.error("Delete failed", error);
    }
  };
  const getProfilePhotoUrl = (filename) => {
    if (!filename) return null;
    const base = api.defaults.baseURL;
    return `${base}/api/users/profile-photo/${filename}`;
  };

  // Function to detect and linkify URLs in text
  const linkifyText = (text) => {
    if (!text) return text;

    // URL regex pattern
    const urlPattern = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
    const parts = text.split(urlPattern);

    return parts.map((part, index) => {
      if (part.match(urlPattern)) {
        const url = part.startsWith('http') ? part : `https://${part}`;
        return (
          <a
            key={index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-300 underline hover:text-blue-200"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  // Format date label for chat date separators
  const formatDateLabel = (dateString) => {
    if (!dateString) return '';

    const messageDate = new Date(dateString);
    const istOffset = 5.5 * 60 * 60 * 1000; // IST offset
    const messageISTDate = new Date(messageDate.getTime() + istOffset);

    const today = getCurrentISTDate();
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);

    // Get date components in IST
    const msgDate = new Date(messageISTDate.getFullYear(), messageISTDate.getUTCMonth(), messageISTDate.getUTCDate());
    const todayDate = new Date(today.getFullYear(), today.getUTCMonth(), today.getUTCDate());
    const yesterdayDate = new Date(yesterday.getFullYear(), yesterday.getUTCMonth(), yesterday.getUTCDate());

    // Compare dates (ignore time)
    if (msgDate.getTime() === todayDate.getTime()) {
      return 'Today';
    } else if (msgDate.getTime() === yesterdayDate.getTime()) {
      return 'Yesterday';
    } else {
      // Format as "January 15, 2024"
      const options = { year: 'numeric', month: 'long', day: 'numeric' };
      return messageISTDate.toLocaleDateString('en-IN', options);
    }
  };

  // Get date string for comparison (YYYY-MM-DD format in IST)
  const getDateString = (dateString) => {
    if (!dateString) return '';
    const messageDate = new Date(dateString);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const messageISTDate = new Date(messageDate.getTime() + istOffset);
    return `${messageISTDate.getFullYear()}-${String(messageISTDate.getUTCMonth() + 1).padStart(2, '0')}-${String(messageISTDate.getUTCDate()).padStart(2, '0')}`;
  };

  // Drag and drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('🎯 Drag enter detected');
    if (e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Check if we're leaving the drop zone container
    const rect = dropZoneRef.current?.getBoundingClientRect();
    if (rect) {
      const x = e.clientX;
      const y = e.clientY;
      if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
        console.log('🚪 Drag leave detected');
        setIsDragging(false);
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy'; // Show copy cursor
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = e.dataTransfer?.files;
    if (droppedFiles && droppedFiles.length > 0) {
      const fileArray = Array.from(droppedFiles);
      console.log(`📎 ${fileArray.length} file(s) dropped`);
      setFiles(prev => [...prev, ...fileArray]);
      toast.success(`📎 ${fileArray.length} file(s) attached! Click Send to upload.`, {
        duration: 3000
      });
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchAllUsers();
    fetchGroups();
  }, []);

  useEffect(() => {
    if (activeTab === 'groups' && selectedGroup) {
      fetchTopics();
      fetchGroupMessages();
    }
  }, [selectedGroup, selectedTopic, activeTab]);

  useEffect(() => {
    if (activeTab === 'direct' && selectedUser) {
      fetchMessages(selectedUser.user_id);
    }
  }, [selectedUser, activeTab]);

  // Handle URL parameter for notification navigation
  useEffect(() => {
    const userId = searchParams.get('user');
    const msgId = searchParams.get('msg');

    if (userId && allUsers.length > 0) {
      const userToSelect = allUsers.find(u => u.id === userId);
      if (userToSelect) {
        setSelectedUser({
          user_id: userToSelect.id,
          user_name: userToSelect.name
        });
        if (msgId) {
          setPendingScrollMessageId(msgId);
        }
        // Clear the URL parameter after setting
        setSearchParams({});
      }
    }
  }, [allUsers, searchParams, setSearchParams]);

  const getScrollViewport = () => {
    if (scrollViewportRef.current) return scrollViewportRef.current;
    const root = messagesContainerRef.current;
    if (!root) return null;
    const viewport = root.querySelector('[data-radix-scroll-area-viewport]');
    if (viewport) {
      scrollViewportRef.current = viewport;
      return viewport;
    }
    return null;
  };

  const scrollToBottom = (behavior = 'auto') => {
    const viewport = getScrollViewport();
    if (!viewport) return;
    if (behavior === 'smooth') {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
    } else {
      viewport.scrollTop = viewport.scrollHeight;
    }
  };

  const scrollToMessage = (messageId) => {
    const viewport = getScrollViewport();
    if (!viewport) return false;
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return false;
    const top = el.offsetTop;
    viewport.scrollTo({ top: Math.max(0, top - 16), behavior: 'smooth' });
    return true;
  };

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.user_id);
      // Clear unread count for this user when opening chat
      setUnreadCounts(prev => {
        const newCounts = { ...prev };
        delete newCounts[selectedUser.user_id];
        return newCounts;
      });

      // Also clear unread count in conversations list and re-sort
      setConversations(prev => {
        const updated = prev.map(conv =>
          conv.user_id === selectedUser.user_id
            ? { ...conv, unread_count: 0 }
            : conv
        );

        // Re-sort: unread first, then by time
        return updated.sort((a, b) => {
          const aHasUnread = (a.unread_count || 0) > 0;
          const bHasUnread = (b.unread_count || 0) > 0;
          if (aHasUnread && !bHasUnread) return -1;
          if (!aHasUnread && bHasUnread) return 1;
          const timeA = new Date(a.last_message_time || a.timestamp || 0);
          const timeB = new Date(b.last_message_time || b.timestamp || 0);
          return timeB - timeA;
        });
      });
    }
  }, [selectedUser]);

  useEffect(() => {
    if (!messagesContainerRef.current) return;
    const viewport = getScrollViewport();
    if (!viewport) return;

    const onScroll = () => {
      const distanceFromBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      setIsAtBottom(distanceFromBottom < 120);
    };

    viewport.addEventListener('scroll', onScroll);
    onScroll();
    return () => viewport.removeEventListener('scroll', onScroll);
  }, [selectedUser, selectedGroup, selectedTopic, messagesContainerRef.current]);

  // Listen for WebSocket messages in real-time
  useEffect(() => {
    if (wsMessages.length > 0) {
      const latestMessage = wsMessages[wsMessages.length - 1];
      console.log('💬 DM WebSocket message received:', latestMessage);

      // Handle typing indicator
      if (latestMessage.type === 'typing') {
        const typingUserId = latestMessage.user_id;
        if (selectedUser && typingUserId === selectedUser.user_id) {
          setTypingUsers(prev => ({ ...prev, [typingUserId]: true }));
          // Clear typing after 3 seconds
          if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
          }
          typingTimeoutRef.current = setTimeout(() => {
            setTypingUsers(prev => {
              const newState = { ...prev };
              delete newState[typingUserId];
              return newState;
            });
          }, 3000);
        } else if (selectedGroup && latestMessage.stream_id === selectedGroup.id) {
          setTypingUsers(prev => {
            const streamKey = `stream_${selectedGroup.id}`;
            const currentTyping = prev[streamKey] || [];
            if (!currentTyping.includes(typingUserId)) {
              return { ...prev, [streamKey]: [...currentTyping, typingUserId] };
            }
            return prev;
          });
          // Clear typing after 3 seconds
          if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
          }
          typingTimeoutRef.current = setTimeout(() => {
            setTypingUsers(prev => {
              const streamKey = `stream_${selectedGroup.id}`;
              const currentTyping = prev[streamKey] || [];
              return { ...prev, [streamKey]: currentTyping.filter(id => id !== typingUserId) };
            });
          }, 3000);
        }
        return; // Don't process typing as message
      }

      // Check if it's a DM message type
      if (latestMessage.type === 'dm_message' || latestMessage.type === 'new_message') {
        const msg = latestMessage.message || latestMessage;
        console.log('📩 Processing DM message:', msg);

        const otherUserId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        const isFromOtherUser = msg.sender_id !== user.id;
        const isCurrentlyViewing = selectedUser && selectedUser.user_id === otherUserId;
        const shouldIncrementUnread = isFromOtherUser && !isCurrentlyViewing;

        // Update conversations list to move this chat to top (WhatsApp style)
        setConversations((prevConversations) => {
          const existingConvIndex = prevConversations.findIndex(c => c.user_id === otherUserId);

          if (existingConvIndex >= 0) {
            // Get current unread count
            const currentUnread = prevConversations[existingConvIndex].unread_count || 0;

            // Get sender name for last message preview
            let lastMessageSender = null;
            if (msg.sender_id === user.id) {
              lastMessageSender = "You";
            } else {
              // Find sender user from allUsers
              const senderUser = allUsers.find(u => u.id === msg.sender_id);
              lastMessageSender = senderUser ? senderUser.name : "User";
            }

            // Format last message text
            let lastMessageText = msg.message_text || "";
            if (!lastMessageText.trim() && msg.attachments && msg.attachments.length > 0) {
              lastMessageText = "📎 File attachment";
            }

            // Update existing conversation and move to top
            const updatedConv = {
              ...prevConversations[existingConvIndex],
              last_message_time: msg.timestamp,
              last_message_text: lastMessageText,
              last_message_sender: lastMessageSender,
              unread_count: shouldIncrementUnread ? currentUnread + 1 : currentUnread
            };

            // Move to top - prioritize unread conversations
            const otherConversations = prevConversations.filter(c => c.user_id !== otherUserId);
            const hasUnread = updatedConv.unread_count > 0;

            // Sort other conversations: unread first, then by time
            const sortedOthers = otherConversations.sort((a, b) => {
              const aHasUnread = (a.unread_count || 0) > 0;
              const bHasUnread = (b.unread_count || 0) > 0;
              if (aHasUnread && !bHasUnread) return -1;
              if (!aHasUnread && bHasUnread) return 1;
              const timeA = new Date(a.last_message_time || a.timestamp || 0);
              const timeB = new Date(b.last_message_time || b.timestamp || 0);
              return timeB - timeA;
            });

            // Put updated conversation at the top if it has unread, otherwise after other unread conversations
            let newConversations;
            if (hasUnread) {
              newConversations = [updatedConv, ...sortedOthers];
            } else {
              const unreadConversations = sortedOthers.filter(c => (c.unread_count || 0) > 0);
              const readConversations = sortedOthers.filter(c => (c.unread_count || 0) === 0);
              newConversations = [...unreadConversations, updatedConv, ...readConversations];
            }

            console.log('📌 Moving conversation to top for user:', otherUserId, 'Unread:', updatedConv.unread_count);
            return newConversations;
          } else {
            // New conversation - fetch conversations to get user details
            console.log('🆕 New conversation detected, fetching...');
            fetchConversations();
            return prevConversations;
          }
        });

        // Also update allUsers list for consistency
        setAllUsers((prevUsers) => {
          const userIndex = prevUsers.findIndex(u => u.id === otherUserId);
          if (userIndex > 0) {
            const userToMove = prevUsers[userIndex];
            return [userToMove, ...prevUsers.filter(u => u.id !== otherUserId)];
          }
          return prevUsers;
        });

        // Update unread count state if message is from someone else and not in current chat
        if (shouldIncrementUnread) {
          setUnreadCounts(prev => {
            const newCount = (prev[otherUserId] || 0) + 1;
            console.log('📬 Incremented unread count for user:', otherUserId, 'New count:', newCount);
            return {
              ...prev,
              [otherUserId]: newCount
            };
          });
        }

        // If this is the currently selected conversation, add message
        if (selectedUser) {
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
              // Scroll to bottom when new message arrives
              setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
              }, 100);
              return [...prev, msg];
            });
          }
        }

        // Refresh conversations to update last message preview
        fetchConversations();
      } else if (latestMessage.type === 'stream_message') {
        // Handle group/stream messages
        const msg = latestMessage.message || latestMessage;
        console.log('📩 Processing stream message:', msg);

        if (selectedGroup && msg.stream_id === selectedGroup.id && msg.topic === selectedTopic) {
          setMessages((prev) => {
            const exists = prev.some(m => m.id === msg.id);
            if (exists) {
              console.log('⚠️ Duplicate message, skipping');
              return prev;
            }
            console.log('✅ Adding new stream message to chat');
            // Mark as read immediately for sender
            if (msg.sender_id === user.id) {
              if (!msg.read_by) msg.read_by = [];
              if (!msg.read_by.includes(user.id)) {
                msg.read_by.push(user.id);
              }
            }
            // Scroll to bottom when new message arrives
            setTimeout(() => {
              messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }, 100);
            return [...prev, msg];
          });

          // Refresh group messages to update read status
          fetchGroupMessages();
        }
      }
    }
  }, [wsMessages, selectedUser, selectedGroup, selectedTopic, user]);

  // Auto-scroll to bottom when messages change or chat opens
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (pendingScrollMessageId) {
        const ok = scrollToMessage(pendingScrollMessageId);
        if (ok) {
          setPendingScrollMessageId(null);
          return;
        }
      }
      if (isAtBottom) {
        scrollToBottom('auto');
      }
    }, 80);
    return () => clearTimeout(timeout);
  }, [messages, selectedUser, selectedGroup, pendingScrollMessageId, isAtBottom]);

  // Scroll to bottom immediately when chat opens
  useEffect(() => {
    if (selectedUser || selectedGroup) {
      setTimeout(() => scrollToBottom('auto'), 250);
    }
  }, [selectedUser, selectedGroup]);

  const fetchConversations = async () => {
    try {
      const response = await api.get('/api/chat/dm/conversations');
      console.log('📋 Fetched conversations:', response.data);

      // Sort conversations: unread first, then by last message time (most recent first)
      const sortedConversations = response.data.sort((a, b) => {
        // First, prioritize conversations with unread messages
        const aUnreadCount = a.unread_count || 0;
        const bUnreadCount = b.unread_count || 0;
        const aHasUnread = aUnreadCount > 0;
        const bHasUnread = bUnreadCount > 0;

        // If both have unread, sort by unread count (more unread = higher priority)
        if (aHasUnread && bHasUnread) {
          if (aUnreadCount !== bUnreadCount) {
            return bUnreadCount - aUnreadCount; // More unread first
          }
        } else if (aHasUnread && !bHasUnread) {
          return -1; // Unread always comes first
        } else if (!aHasUnread && bHasUnread) {
          return 1; // Unread always comes first
        }

        // Then sort by last message time (most recent first)
        const timeA = new Date(a.last_message_time || a.timestamp || 0).getTime();
        const timeB = new Date(b.last_message_time || b.timestamp || 0).getTime();
        return timeB - timeA; // Descending order (newest first)
      });

      console.log('📊 Sorted conversations (unread first, then by time):', sortedConversations.map(c => ({
        user: c.user_name,
        unread: c.unread_count || 0,
        time: c.last_message_time
      })));

      // Ensure conversations maintain order - unread first, then by time
      setConversations(sortedConversations);

      // Extract unread counts
      const unreadMap = {};
      sortedConversations.forEach(conv => {
        if (conv.unread_count > 0) {
          unreadMap[conv.user_id] = conv.unread_count;
          console.log('📬 Unread count for', conv.user_name, ':', conv.unread_count);
        }
      });
      setUnreadCounts(unreadMap);
      console.log('📊 Total unread counts:', unreadMap);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await api.get('/api/users');
      const users = response.data;
      setAllUsers(users);
      // Extract last seen times
      const lastSeenMap = {};
      users.forEach(u => {
        if (u.last_seen) {
          lastSeenMap[u.id] = u.last_seen;
        }
      });
      setUserLastSeen(prev => ({ ...prev, ...lastSeenMap }));
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const response = await api.get(`/api/chat/dm/${userId}`);
      setMessages(response.data);
      // Get user info from allUsers list for last seen
      const userInfo = allUsers.find(u => u.id === userId);
      if (userInfo && userInfo.last_seen) {
        setUserLastSeen(prev => ({ ...prev, [userId]: userInfo.last_seen }));
      }
    } catch (error) {
      toast.error('Failed to fetch messages');
    }
  };

  // Groups functions
  const fetchGroups = async () => {
    try {
      const response = await api.get('/api/chat/streams');
      setGroups(response.data);
      if (response.data.length > 0 && !selectedGroup) {
        // Auto-select first group if available and no group selected
        const streamId = searchParams.get('stream');
        if (streamId) {
          const group = response.data.find(g => g.id === streamId);
          if (group) {
            setSelectedGroup(group);
            setActiveTab('groups');
          }
        }
      }
    } catch (error) {
      toast.error('Failed to fetch groups');
    }
  };

  const fetchTopics = async () => {
    if (!selectedGroup) return;
    try {
      const response = await api.get(`/api/chat/messages/${selectedGroup.id}/topics`);
      setTopics(response.data || []);
    } catch (error) {
      console.error('Failed to fetch topics');
    }
  };

  const fetchGroupMessages = async () => {
    if (!selectedGroup) return;
    try {
      const response = await api.get(`/api/chat/messages`, {
        params: {
          stream_id: selectedGroup.id,
          topic: selectedTopic,
        },
      });
      setMessages(response.data);
      // Mark all messages as read immediately when fetching
      const unreadMessages = response.data.filter(msg =>
        msg.sender_id !== user.id && (!msg.read_by || !msg.read_by.includes(user.id))
      );
      if (unreadMessages.length > 0) {
        // Mark as read in backend
        for (const msg of unreadMessages) {
          try {
            await api.post(`/api/chat/messages/${msg.id}/mark-read`);
          } catch (e) {
            console.error('Failed to mark message as read:', e);
          }
        }
        // Update local state
        setMessages(prev => prev.map(m => {
          if (unreadMessages.some(um => um.id === m.id)) {
            return { ...m, read_by: [...(m.read_by || []), user.id] };
          }
          return m;
        }));
      }
    } catch (error) {
      toast.error('Failed to fetch group messages');
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/chat/streams', {
        ...groupForm,
        members: selectedMembers,
      });
      toast.success('Group created successfully');
      setShowCreateGroup(false);
      setGroupForm({ name: '', description: '', type: 'team', members: [] });
      setSelectedMembers([]);
      fetchGroups();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create group');
    }
  };

  const handleAddMember = async (userId) => {
    if (!selectedGroup) return;
    try {
      await api.post(`/api/chat/streams/${selectedGroup.id}/add-user`, null, {
        params: { user_id: userId }
      });
      toast.success('Member added successfully');
      fetchGroups();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!selectedGroup) return;
    try {
      await api.post(`/api/chat/streams/${selectedGroup.id}/remove-user`, null, {
        params: { user_id: userId }
      });
      toast.success('Member removed successfully');
      fetchGroups();
      // If current user was removed, clear selection
      if (userId === user.id) {
        setSelectedGroup(null);
        setMessages([]);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove member');
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    if (!window.confirm(`Are you sure you want to delete the group "${selectedGroup.name}"? This will delete all messages in this group.`)) {
      return;
    }
    try {
      await api.delete(`/api/chat/streams/${selectedGroup.id}`);
      toast.success('Group deleted successfully');
      setSelectedGroup(null);
      setMessages([]);
      fetchGroups();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete group');
    }
  };

  const handleEmojiClick = (emojiObject) => {
    setMessageText(prev => prev + emojiObject.emoji);
    setShowEmojiPicker(false);
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      // Determine endpoint based on active tab
      const endpoint = selectedGroup
        ? `/api/chat/messages/${messageId}/react`
        : `/api/chat/dm/${messageId}/react`;

      const response = await api.put(endpoint, { emoji });

      // Update local message with updated reactions from backend
      setMessages(prev => prev.map(msg => {
        if (msg.id === messageId) {
          return {
            ...msg,
            reactions: response.data.reactions || []
          };
        }
        return msg;
      }));

      setReactingToMessage(null);

      if (response.data.action === 'removed') {
        toast.success('Reaction removed!');
      } else {
        toast.success('Reaction added!');
      }
    } catch (error) {
      toast.error('Failed to react to message');
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileArray = Array.from(e.target.files);
      setFiles(prev => [...prev, ...fileArray]);
      toast.success(`${fileArray.length} file(s) selected`);
    }
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Handle paste image from clipboard
  const handlePasteImage = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      // Check if pasted item is an image
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();

        const blob = item.getAsFile();
        if (blob) {
          // Convert blob to File object
          const file = new File([blob], `pasted-image-${Date.now()}.png`, { type: blob.type });
          setFiles(prev => [...prev, file]);
          toast.success('Image pasted! Click Send to upload.');
        }
        break;
      }
    }
  };

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
        setReactingToMessage(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    // Prevent multiple simultaneous sends
    if (isSending || isUploading) {
      console.log('🚫 Message send already in progress, ignoring duplicate click');
      return;
    }

    if (!messageText.trim() && files.length === 0) return;
    if (!selectedUser && !selectedGroup) return;

    // Set sending state immediately to prevent duplicate clicks
    setIsSending(true);

    const formData = new FormData();

    // Handle Direct Message
    if (selectedUser) {
      formData.append('receiver_id', selectedUser.user_id);
      formData.append('message_text', messageText || ''); // Send empty string if no text but has file

      // Handle Group Message
    } else if (selectedGroup) {
      formData.append('stream_id', selectedGroup.id);
      formData.append('topic', selectedTopic);
      formData.append('message_text', messageText || '');
      formData.append('mentions', JSON.stringify([]));
    }

    // Add reply_to if replying
    if (replyingTo) {
      formData.append('reply_to', replyingTo.id);
    }

    // Add multiple files
    if (files.length > 0) {
      console.log(`📤 Starting upload of ${files.length} file(s)`);
      files.forEach((file, index) => {
        formData.append('files', file); // Changed from 'file' to 'files'
        console.log(`  - File ${index + 1}: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
      });
    }

    try {
      // Use XMLHttpRequest for upload progress tracking
      if (files.length > 0) {
        // Set uploading state with a slight delay to ensure UI updates
        setIsUploading(true);
        setUploadProgress(0);

        // Small delay to ensure state updates are rendered
        await new Promise(resolve => setTimeout(resolve, 100));

        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          const token = localStorage.getItem('token');

          // Track upload progress
          xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
              const percentComplete = Math.round((e.loaded / e.total) * 100);
              console.log('📊 Upload progress:', percentComplete + '%', `(${e.loaded}/${e.total} bytes)`);
              setUploadProgress(percentComplete);
            }
          });

          // Also track when upload starts
          xhr.upload.addEventListener('loadstart', () => {
            console.log('🚀 Upload started');
            setUploadProgress(1); // Show at least 1% to indicate start
          });

          // Handle successful upload
          xhr.addEventListener('load', () => {
            console.log('✅ Upload completed with status:', xhr.status);
            setUploadProgress(100); // Ensure 100% is shown
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              // Try to parse error response
              let errorMessage = `Upload failed with status: ${xhr.status}`;
              try {
                const response = JSON.parse(xhr.responseText);
                if (response.detail) {
                  errorMessage = response.detail;
                }
              } catch (e) {
                // Ignore JSON parse errors
              }
              reject(new Error(errorMessage));
            }
          });

          // Handle upload error
          xhr.addEventListener('error', () => {
            console.error('❌ Upload error occurred');
            reject(new Error('Upload failed'));
          });

          // Start upload - determine endpoint based on selected conversation
          const endpoint = selectedUser ? '/api/chat/dm' : '/api/chat/messages';
          xhr.open('POST', `${api.defaults.baseURL}${endpoint}`);
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          // Don't set Content-Type header - browser will set it automatically with boundary for multipart/form-data
          console.log('🚀 Sending file upload request...');
          console.log('FormData contents:', {
            hasReceiverId: formData.has('receiver_id'),
            hasStreamId: formData.has('stream_id'),
            hasTopic: formData.has('topic'),
            hasMessageText: formData.has('message_text'),
            hasFiles: formData.has('files')
          });
          xhr.send(formData);
        });
      } else {
        // No file, use regular POST
        if (selectedUser) {
          await api.post('/api/chat/dm', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } else if (selectedGroup) {
          formData.append('stream_id', selectedGroup.id);
          formData.append('topic', selectedTopic);
          formData.append('mentions', JSON.stringify([]));
          await api.post('/api/chat/messages', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      // Don't add message here - let WebSocket handle it to avoid duplicates

      // For group messages, mark as read immediately for sender
      if (selectedGroup) {
        // The message will be added via WebSocket, but we can optimistically mark it as read
        // This will be updated when WebSocket message arrives
      }

      setMessageText('');
      setFiles([]);
      setReplyingTo(null);
      setIsUploading(false);
      setUploadProgress(0);
      setIsSending(false); // Reset sending state
      setShowEmojiPicker(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success(files.length > 1 ? `${files.length} files sent!` : 'Message sent!');

      // Update conversations list
      fetchConversations();

      // Refresh group messages to get updated read status
      if (selectedGroup) {
        setTimeout(() => {
          fetchGroupMessages();
        }, 500);
      } else {
        setTimeout(() => {
          fetchMessages(selectedUser.user_id);
        }, 500);
      }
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

      // Reset upload state on error
      setIsUploading(false);
      setUploadProgress(0);
      setIsSending(false); // Reset sending state on error
    }
  };

  // Check if user is group admin
  const isGroupAdmin = selectedGroup && selectedGroup.created_by === user.id;
  const canManageGroup = isGroupAdmin || user.role === 'ceo' || user.role === 'manager';

  return (
    <div className="flex h-[calc(100vh-150px)] bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-slate-200 dark:border-slate-700 flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700">
          <button
            onClick={() => {
              setActiveTab('direct');
              setSelectedGroup(null);
              setMessages([]);
            }}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'direct'
              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 border-b-2 border-blue-600'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
          >
            Direct Messages
          </button>
          <button
            onClick={() => {
              setActiveTab('groups');
              setSelectedUser(null);
              setMessages([]);
              if (groups.length > 0 && !selectedGroup) {
                setSelectedGroup(groups[0]);
              }
            }}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'groups'
              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 border-b-2 border-blue-600'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
          >
            Groups
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          {activeTab === 'direct' ? (
            <>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 mb-3">Direct Messages</h3>
              <Input placeholder="Search users..." className="w-full" />
            </>
          ) : (
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 dark:text-slate-100">Groups</h3>
              <Dialog open={showCreateGroup} onOpenChange={setShowCreateGroup}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Group</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateGroup} className="space-y-4">
                    <div>
                      <Label>Group Name</Label>
                      <Input
                        placeholder="Group name"
                        value={groupForm.name}
                        onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        placeholder="Description"
                        value={groupForm.description}
                        onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Type</Label>
                      <Select
                        value={groupForm.type}
                        onValueChange={(value) => setGroupForm({ ...groupForm, type: value })}
                      >
                        <SelectTrigger>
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
                        {allUsers.map((u) => (
                          <div key={u.id} className="flex items-center space-x-2 py-2">
                            <input
                              type="checkbox"
                              id={`member-${u.id}`}
                              checked={selectedMembers.includes(u.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedMembers([...selectedMembers, u.id]);
                                } else {
                                  setSelectedMembers(selectedMembers.filter(id => id !== u.id));
                                }
                              }}
                              className="rounded border-gray-300"
                            />
                            <label htmlFor={`member-${u.id}`} className="text-sm cursor-pointer flex-1">
                              {u.name} ({u.role})
                            </label>
                          </div>
                        ))}
                      </ScrollArea>
                    </div>
                    <Button type="submit" className="w-full">
                      Create Group
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2">
            {activeTab === 'direct' ? (
              <>
                {/* Show conversations first (sorted by recent activity) */}
                {conversations.map((conv) => {
                  const u = allUsers.find(user => user.id === conv.user_id);
                  if (!u) return null;

                  const unreadCount = conv.unread_count || unreadCounts[u.id] || 0;
                  const lastFromMe = conv.last_message_sender === 'You';
                  const isMe = u.id === user?.id;
                  const rawDisplayName = u.nickname?.trim() ? u.nickname : u.name;
                  const userDisplayName = isMe ? `${rawDisplayName} (You )` : rawDisplayName;

                  return (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUser({ user_id: u.id, user_name: userDisplayName })}
                      className={`w-full p-3 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors relative mb-1 ${selectedUser?.user_id === u.id ? 'bg-blue-100 dark:bg-blue-900/30' : ''
                        } ${unreadCount > 0 ? 'bg-green-50 dark:bg-green-900/10' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold flex-shrink-0 overflow-hidden">
                          {u.profile_photo ? (
                            <img
                              src={getProfilePhotoUrl(u.profile_photo)}
                              alt={userDisplayName || 'User'}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            rawDisplayName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-1">
                            <div className={`font-medium truncate ${unreadCount > 0 ? 'font-bold text-slate-900 dark:text-slate-100' : 'text-slate-900 dark:text-slate-100'}`}>
                              {userDisplayName}
                            </div>
                            <div className="flex flex-col items-end ml-2 flex-shrink-0">
                              {conv.last_message_time && (
                                <div className={`text-xs ${unreadCount > 0 ? 'text-green-600 dark:text-green-400 font-semibold' : 'text-slate-400 dark:text-slate-500'}`}>
                                  {new Date(conv.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              )}
                              {unreadCount > 0 && (
                                <div className="mt-1 w-6 h-6 bg-green-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                                  {unreadCount > 99 ? '99+' : unreadCount}
                                </div>
                              )}
                            </div>
                          </div>
                          {/* Last message preview */}
                          {conv.last_message_text && (
                            <div className={`text-xs truncate ${unreadCount > 0 ? 'text-slate-700 dark:text-slate-300 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                              {unreadCount > 0 && !lastFromMe ? (
                                <>
                                  <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 font-bold">
                                    +{unreadCount} new msg
                                  </span>
                                  <span className="text-slate-600 dark:text-slate-400"> • </span>
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">{conv.last_message_sender}: </span>
                                  <span>{conv.last_message_text}</span>
                                </>
                              ) : (
                                <>
                                  {conv.last_message_sender && !lastFromMe && (
                                    <span className="font-semibold">~{conv.last_message_sender}: </span>
                                  )}
                                  {conv.last_message_text}
                                </>
                              )}
                            </div>
                          )}
                          {!conv.last_message_text && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 capitalize italic">
                              {u.role.replace('_', ' ')}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Then show users without conversations */}
                {allUsers.filter(u => !conversations.find(c => c.user_id === u.id)).map((u) => {
                  const isMe = u.id === user?.id;
                  const rawDisplayName = u.nickname?.trim() ? u.nickname : u.name;
                  const userDisplayName = isMe ? `${rawDisplayName} (You)` : rawDisplayName;
                  return (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUser({ user_id: u.id, user_name: userDisplayName })}
                      className={`w-full p-3 rounded-lg border-b text-left hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors mb-1 ${selectedUser?.user_id === u.id ? 'bg-blue-100 dark:bg-blue-900/30' : ''
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold flex-shrink-0 overflow-hidden">
                          {u.profile_photo ? (
                            <img
                              src={getProfilePhotoUrl(u.profile_photo)}
                              alt={userDisplayName || 'User'}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            rawDisplayName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">{userDisplayName} {!isMe && u.nickname?.trim() && (` - ${u.name}`)}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">{u.role.replace('_', ' ')}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </>
            ) : (
              <>
                {/* Groups list */}
                {groups.map((group) => (
                  <button
                    key={group.id}
                    onClick={() => {
                      setSelectedGroup(group);
                      setSelectedTopic('General');
                    }}
                    className={`w-full flex items-center gap-2 p-3 rounded-lg text-left transition-colors mb-1 ${selectedGroup?.id === group.id
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                  >
                    <Hash className="h-4 w-4" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{group.name}</div>
                      {group.description && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {group.description}
                        </div>
                      )}
                    </div>
                    {group.created_by === user.id && (
                      <div className="text-xs text-blue-600 dark:text-blue-400">Admin</div>
                    )}
                  </button>
                ))}
              </>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      {(selectedUser || selectedGroup) ? (
        <div
          ref={dropZoneRef}
          className="flex-1 flex flex-col relative"
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {/* Drag overlay */}
          {isDragging && (
            <div className="absolute inset-0 bg-blue-500/20 dark:bg-blue-400/20 backdrop-blur-sm z-50 flex items-center justify-center border-4 border-dashed border-blue-500 dark:border-blue-400 rounded-lg">
              <div className="text-center">
                <Paperclip className="h-16 w-16 mx-auto mb-4 text-blue-600 dark:text-blue-400" />
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">Drop file here to attach</p>
                <p className="text-sm text-blue-600/80 dark:text-blue-400/80 mt-2">Release to attach the file</p>
              </div>
            </div>
          )}

          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            {selectedUser ? (
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{selectedUser.user_name}</h2>
                {userLastSeen[selectedUser.user_id] && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Last seen: {new Date(userLastSeen[selectedUser.user_id]).toLocaleString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: 'numeric',
                      month: 'short'
                    })}
                  </p>
                )}
              </div>
            ) : selectedGroup ? (
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">#{selectedGroup.name}</h2>
                  {selectedGroup.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{selectedGroup.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowGroupManageDialog(true)}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Manage ({selectedGroup.members?.length || 0})
                  </Button>
                  {canManageGroup && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={handleDeleteGroup}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ) : null}

            {/* Topics for groups */}
            {selectedGroup && (
              <div className="flex gap-2 mt-3 overflow-x-auto">
                {['General', ...topics.map((t) => t._id)].map((topic) => (
                  <button
                    key={topic}
                    onClick={() => setSelectedTopic(topic)}
                    className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${selectedTopic === topic
                      ? 'bg-blue-900 dark:bg-blue-800 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                      }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ScrollArea className="flex-1 p-4" ref={messagesContainerRef}>

            {isSelectionMode && (
              <div className="sticky top-0 z-50 bg-slate-100 dark:bg-slate-800 p-3 mb-4 rounded-lg flex justify-between items-center shadow-md border border-slate-200 dark:border-slate-700">
                <span className="font-semibold text-sm">{selectedMessages.length} Messages Selected</span>
                <div className="flex gap-2">
                  <button onClick={() => { setIsSelectionMode(false); setSelectedMessages([]); }} className="text-sm px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300">Cancel</button>
                  <button onClick={handleBulkDelete} className="text-sm px-3 py-1 bg-red-600 text-white rounded font-bold hover:bg-red-700">Delete Selected</button>
                </div>
              </div>
            )}
            <div className="space-y-4">
              {messages.map((msg, index) => {
                const isMe = msg.sender_id === user.id;
                const isGroupMessage = !!selectedGroup;
                const isSelected = selectedMessages.includes(msg.id);
                // Check if date has changed (compare with previous message)
                const currentDate = getDateString(msg.timestamp);
                const previousDate = index > 0 ? getDateString(messages[index - 1].timestamp) : null;
                const showDateSeparator = currentDate !== previousDate;

                return (
                  // <>
                  <React.Fragment key={msg.id}>
                    {/* Date Separator */}
                    {
                      showDateSeparator && (
                        <div key={`date-${msg.id}`} className="flex items-center justify-center my-4">
                          <div className="px-3 py-1 bg-slate-200 dark:bg-slate-700 rounded-full text-[10px] font-medium text-slate-600 dark:text-slate-400">
                            {formatDateLabel(msg.timestamp)}
                          </div>
                        </div>
                      )
                    }
                    <div className={`flex items-start gap-3 ${isMe ? 'justify-end' : 'justify-start'} group ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg' : ''}`}>
                      {isSelectionMode && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelection(msg.id)}
                          className="mt-4 w-4 h-4 cursor-pointer accent-blue-600"
                        />
                      )}

                      <div id={`msg-${msg.id}`} key={msg.id} className={`relative flex ${isMe ? 'justify-end' : 'justify-start'} ${isGroupMessage ? 'gap-3' : ''} group`}>
                        {/* 🔥 Hover Action Bubble */}
                        <div
                          className={`absolute top-[9px] ${isMe ? 'left-[-110px]' : 'right-[-110px]'} 
  opacity-0 group-hover:opacity-100 transition-all duration-200`}
                        >
                          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 shadow-md border border-slate-200 dark:border-slate-600 px-3 py-2 rounded-full">

                            {/* Copy */}
                            <button
                              onClick={() => navigator.clipboard.writeText(msg.message_text || '')}
                              className="hover:scale-110 transition"
                              title="Copy"
                            >
                              <Copy className="h-3 w-3" />
                            </button>

                            {/* Emoji */}
                            <button
                              onClick={() => setReactingToMessage(msg)}
                              className="hover:scale-110 transition"
                              title="React"
                            >
                              <Smile className="h-3 w-3" />
                              {/* Reply */}
                            </button>
                            <button
                              onClick={() => setReplyingTo(msg)}
                              className="hover:scale-110 transition"
                              title="Reply"
                            >
                              <Reply className={`h-3 w-3 `} />
                            </button>

                            <button
                              onClick={() => { setShowForwardImageDialog(true); setForwardingImageMessage(msg) }}
                              className="hover:scale-110 transition"
                              title="Forward"
                            >
                              <Forward className={`h-3 w-3 `} />
                            </button>

                            {/* Delete (only CEO) */}
                            {user.role === 'ceo' && (
                              <button
                                onClick={() => {
                                  setIsSelectionMode(true);
                                  toggleSelection(msg.id);
                                }}
                                className="hover:scale-110 transition text-red-500"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        {isGroupMessage && !isMe && (
                          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold flex-shrink-0">
                            {msg.sender_name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                        )}
                        <div className={`max-w-md px-3 py-2 rounded-lg ${isMe ? 'bg-blue-600 dark:bg-blue-800 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100'}`}>
                          {isGroupMessage && !isMe && (
                            <div className="text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">
                              {msg.sender_name}
                            </div>
                          )}
                          {/* Forwarded indicator */}
                          {msg.is_forwarded && (
                            <div className={`text-xs italic mb-1 flex items-center gap-1 ${isMe ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'}`}>
                              <Forward className="h-3 w-3" />
                              Forwarded
                            </div>
                          )}

                          {/* Reply preview */}
                          {msg.reply_to && (
                            <div className={`mb-2 pl-2 border-l-2 ${isMe ? 'border-blue-300' : 'border-slate-400'} p-1 text-sm opacity-75 rounded`}>
                              <div className="flex items-center gap-1">
                                <Reply className="h-3 w-3" />
                                <div className="text-xs font-semibold">{msg.reply_to_sender}</div>
                              </div>
                              <div className="truncate text-xs mt-0.5">{msg.reply_to_text}</div>
                            </div>
                          )}

                          {/* Message text - only show if not empty */}
                          {msg.message_text && msg.message_text.trim() && (
                            <p className="break-words text-[12px] whitespace-pre-wrap mb-0">{linkifyText(msg.message_text)}</p>
                          )}

                          {/* File attachments with preview */}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className={`${msg.message_text && msg.message_text.trim() ? 'mt-2' : ''} space-y-2`}>
                              {msg.attachments.map((att, idx) => {
                                // Handle both string (old format) and object (new format)
                                const filename = typeof att === 'string' ? att : att.filename || att.original_name;
                                const displayName = typeof att === 'string' ? att : (att.original_name || att.filename);
                                const fileUrl = `${api.defaults.baseURL}/api/chat/files/${filename}`;

                                // Check if file is image (improved detection)
                                const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|svg|ico|tiff|tif|heic|heif)$/i;
                                const isImage = imageExtensions.test(displayName) ||
                                  (typeof att === 'object' && att.type && att.type.startsWith('image/')) ||
                                  displayName.toLowerCase().includes('pasted-image');
                                // Check if file is video
                                const videoExtensions = /\.(mp4|webm|ogg|mov|avi|wmv|flv|mkv|m4v|3gp|mpeg|mpg)$/i;
                                const isVideo = videoExtensions.test(displayName) ||
                                  (typeof att === 'object' && att.type && att.type.startsWith('video/'));

                                return (
                                  <div key={idx} className="space-y-1">
                                    {isImage ? (
                                      <div className="rounded-lg overflow-hidden max-w-md">
                                        <img
                                          src={fileUrl}
                                          alt={displayName}
                                          className="max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                                          onClick={() => setSelectedImage({ url: fileUrl, name: displayName, message: msg })}
                                          loading="lazy"
                                        />
                                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                                          {displayName}
                                        </div>
                                      </div>
                                    ) : isVideo ? (
                                      <div className="rounded-lg overflow-hidden max-w-md">
                                        <video
                                          src={fileUrl}
                                          controls
                                          className="max-w-full h-auto"
                                          preload="metadata"
                                        >
                                          Your browser does not support the video tag.
                                        </video>
                                        <a
                                          href={fileUrl}
                                          download={displayName}
                                          className={`text-xs flex items-center gap-1 mt-1 ${isMe ? 'text-blue-100 hover:text-white' : 'text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300'}`}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <Paperclip className="h-3 w-3" />
                                          {displayName}
                                        </a>
                                      </div>
                                    ) : (
                                      <a
                                        href={fileUrl}
                                        download={displayName}
                                        className={`flex items-center gap-2 text-sm underline ${isMe ? 'text-blue-100 hover:text-white' : 'text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300'}`}
                                      >
                                        <Paperclip className="h-3 w-3" />
                                        {displayName}
                                      </a>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <div className="flex items-center justify-end text-xs  opacity-75">
                            {/* <span className='text-[10px]'>{toISTTimeString(msg.timestamp)}</span> */}
                            <span className='text-[10px]'>{toISTTimeString(msg.timestamp)}</span>
                            <div className="flex items-center gap-2">
                              {/* Read receipt for sent messages */}
                              {isMe && msg.is_read && (
                                <CheckCheck className="h-3 w-3 text-blue-300 ms-1" title="Read" />
                              )}
                              {/* Action buttons - show on hover (available for all messages) */}
                              {/* <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                <button
                                  onClick={() => setReactingToMessage(msg)}
                                  className={`p-1 rounded ${isMe
                                    ? 'hover:bg-white/20'
                                    : 'hover:bg-slate-200 dark:hover:bg-slate-600'
                                    }`}
                                  title="React with emoji"
                                >
                                  <Smile className={`h-3 w-3 ${isMe ? '' : 'text-slate-600 dark:text-slate-400'}`} />
                                </button>
                                <button
                                  onClick={() => setReplyingTo(msg)}
                                  className={`p-1 rounded ${isMe
                                    ? 'hover:bg-white/20'
                                    : 'hover:bg-slate-200 dark:hover:bg-slate-600'
                                    }`}
                                  title="Reply"
                                >
                                  <Reply className={`h-3 w-3 ${isMe ? '' : 'text-slate-600 dark:text-slate-400'}`} />
                                </button>
                                {user.role === 'ceo' && (
                                  <button onClick={() => { setIsSelectionMode(true); toggleSelection(msg.id); }} className="p-1 rounded hover:bg-white/20"><Trash2 className="h-3 w-3" /></button>
                                )}

                              </div> */}
                            </div>
                          </div>

                          {/* Reactions Display - Clickable to toggle reaction */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            // <div className="flex gap-1 mt-2 flex-wrap">
                            <div
                              className={`absolute -bottom-4 ${isMe ? 'right-2' : 'left-2'} flex gap-1 flex-wrap`}
                            >
                              {Object.entries(
                                msg.reactions.reduce((acc, reaction) => {
                                  const key = reaction.emoji;
                                  if (!acc[key]) {
                                    acc[key] = { emoji: key, users: [] };
                                  }
                                  acc[key].users.push(reaction);
                                  return acc;
                                }, {})
                              ).map(([emoji, data]) => {
                                const userReacted = data.users.some(r => r.user_id === user.id);
                                const otherUsers = data.users.filter(r => r.user_id !== user.id);
                                const tooltip = userReacted
                                  ? `You ${otherUsers.length > 0 ? `, ${otherUsers.map(u => u.user_name).join(', ')}` : ''}`
                                  : data.users.map(u => u.user_name).join(', ');

                                return (
                                  <button
                                    key={emoji}
                                    onClick={() => handleReaction(msg.id, emoji)}
                                    // className={` rounded-full text-xs cursor-pointer transition-all hover:scale-110 ${isMe
                                    //   ? userReacted
                                    //     ? 'bg-blue-400 text-white ring-2 ring-white/50'
                                    //     : 'bg-white/20 text-white hover:bg-white/30'
                                    //   : userReacted
                                    //     ? 'bg-blue-500 dark:bg-blue-600 text-white ring-2 ring-slate-400/50'
                                    //     : 'bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-500'
                                    //   }`}
                                    className={`px-[5px] py-[2px] rounded-full text-[12px] shadow-md border transition-all
          ${isMe
                                        ? 'bg-white  dark:bg-slate-800 text-slate-800 dark:text-white border border-black'
                                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white border border-black'
                                      }`}
                                    title={tooltip}
                                  >
                                    {emoji} {data.users.length > 1 && <span className="ml-1">{data.users.length}</span>}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Emoji Reaction Picker - Position relative to message */}
                        {reactingToMessage?.id === msg.id && (
                          <div ref={emojiPickerRef} className="absolute z-50 shadow-2xl">
                            <EmojiPicker
                              onEmojiClick={(emojiObj) => handleReaction(msg.id, emojiObj.emoji)}
                              searchDisabled
                              skinTonesDisabled
                              height={350}
                              width={300}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                  </React.Fragment>
                );
              })}
              {/* Typing indicator */}
              {selectedUser && typingUsers[selectedUser.user_id] && (
                <div className="flex justify-start mb-2">
                  <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-3 max-w-md">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-sm">
                      <span className="animate-pulse">●</span>
                      <span>{selectedUser.user_name} is typing...</span>
                    </div>
                  </div>
                </div>
              )}
              {selectedGroup && typingUsers[`stream_${selectedGroup.id}`] && typingUsers[`stream_${selectedGroup.id}`].length > 0 && (
                <div className="flex justify-start mb-2">
                  <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-3 max-w-md">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-sm">
                      <span className="animate-pulse">●</span>
                      <span>
                        {typingUsers[`stream_${selectedGroup.id}`].map((userId, idx) => {
                          const typingUser = allUsers.find(u => u.id === userId);
                          return typingUser ? typingUser.name : 'Someone';
                        }).join(', ')} {typingUsers[`stream_${selectedGroup.id}`].length === 1 ? 'is' : 'are'} typing...
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {
            !isAtBottom && (
              <div className="absolute bottom-24 right-6 z-40">
                <button
                  onClick={() => {
                    scrollToBottom('smooth');
                    setIsAtBottom(true);
                  }}
                  className="px-2 py-2 rounded-full bg-[#334155] text-white shadow-lg hover:bg-[#334155]-800 transition-colors"
                  data-testid="new-messages-button"
                >
                  {/* New messages */}
                  <ChevronsDown />
                </button>
              </div>
            )
          }

          <div className="p-4 border-t border-slate-200 dark:border-slate-700">
            <form onSubmit={handleSendMessage} className="space-y-2">
              {/* Replying To Preview */}
              {replyingTo && (
                <div className="flex items-start gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 border-l-2 border-blue-500 rounded">
                  <Reply className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Replying to {replyingTo.sender_id === user.id ? 'yourself' : selectedUser.user_name}
                    </div>
                    {/* <div className="text-sm text-slate-700 dark:text-slate-300 truncate"> */}
                    <div className="text-sm text-slate-700 dark:text-slate-300 break-words whitespace-pre-wrap">

                      {replyingTo.message_text}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Multiple Files Preview */}
              {files.length > 0 && !isUploading && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {files.length} file(s) attached
                  </div>
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
                      <Paperclip className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm text-slate-700 dark:text-slate-300 flex-1 truncate">{file.name}</span>
                      <span className="text-xs text-blue-600 dark:text-blue-400 mr-2">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload Progress - ALWAYS show when files are selected and uploading */}
              {files.length > 0 && isUploading && (
                <div className="space-y-1 bg-blue-50 dark:bg-blue-900/20 p-3 rounded border border-blue-200 dark:border-blue-700">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span className="text-blue-700 dark:text-blue-300">📤 Uploading file...</span>
                    <span className="text-blue-700 dark:text-blue-300">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-blue-600 dark:bg-blue-500 h-3 rounded-full transition-all duration-200 flex items-center justify-center"
                      style={{ width: `${uploadProgress}%`, minWidth: uploadProgress > 0 ? '20px' : '0' }}
                    >
                      {uploadProgress > 10 && (
                        <span className="text-white text-xs font-bold">{uploadProgress}%</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-blue-600 dark:text-blue-400">
                    Please wait while file is being uploaded...
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  onChange={handleFileInputChange}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach files (multiple)"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>

                {/* Emoji Picker Button */}
                <div className="relative">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    data-testid="emoji-picker-button"
                    title="Add emoji"
                  >
                    <Smile className="h-4 w-4" />
                  </Button>

                  {/* Emoji Picker Popup */}
                  {showEmojiPicker && (
                    <div ref={emojiPickerRef} className="absolute bottom-12 left-0 z-50 shadow-2xl">
                      <EmojiPicker
                        onEmojiClick={handleEmojiClick}
                        searchDisabled
                        skinTonesDisabled
                        height={350}
                        width={300}
                      />
                    </div>
                  )}
                </div>

                <Input value={messageText} onChange={(e) => {
                  setMessageText(e.target.value); // Send typing indicator (debounced) 
                  if (e.target.value.trim() && ws && ws.readyState === WebSocket.OPEN) { // Clear previous timeout 
                    if (typingTimeoutRef.current) { clearTimeout(typingTimeoutRef.current); } // Send typing indicator 
                    if (selectedUser) { sendWebSocketMessage({ type: 'typing', user_id: user.id }); } else if (selectedGroup) { sendWebSocketMessage({ type: 'typing', user_id: user.id, stream_id: selectedGroup.id, topic: selectedTopic }); }
                    // Stop typing indicator after 2 seconds of no typing 
                    typingTimeoutRef.current = setTimeout(() => { // Typing stopped - will be cleared by next message or timeout 
                    }, 2000);
                  }
                }} onPaste={handlePasteImage} placeholder="Type a message..." className="flex-1 " />
                {/* <Textarea
                  rows={1}
                  value={messageText}
                  onChange={(e) => {
                    setMessageText(e.target.value);

                    if (e.target.value.trim() && ws && ws.readyState === WebSocket.OPEN) {
                      if (typingTimeoutRef.current) {
                        clearTimeout(typingTimeoutRef.current);
                      }

                      if (selectedUser) {
                        sendWebSocketMessage({
                          type: 'typing',
                          user_id: user.id
                        });
                      } else if (selectedGroup) {
                        sendWebSocketMessage({
                          type: 'typing',
                          user_id: user.id,
                          stream_id: selectedGroup.id,
                          topic: selectedTopic
                        });
                      }

                      typingTimeoutRef.current = setTimeout(() => { }, 2000);
                    }
                  }}
                  onKeyDown={(e) => {
                    // Enter = Send Message
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();

                      if ((!messageText.trim() && files.length === 0) || isUploading || isSending) {
                        return;
                      }

                      handleSendMessage(e); // tamaro send function
                    }

                    // Shift + Enter = New Line
                    // Default textarea behavior automatically kaam karse
                  }}
                  onPaste={handlePasteImage}
                  placeholder="Type a message..."
                  className="flex-1 resize-none"
                /> */}
                <Button type="submit" disabled={(!messageText.trim() && files.length === 0) || isUploading || isSending}>
                  {isUploading || isSending ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                      {isUploading ? `${uploadProgress}%` : 'Sending...'}
                    </>
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div >
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-500 dark:text-slate-400">
          {activeTab === 'direct' ? 'Select a user to start chatting' : 'Select a group to start chatting'}
        </div>
      )}

      {/* Group Management Dialog */}
      <Dialog open={showGroupManageDialog} onOpenChange={setShowGroupManageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Group: {selectedGroup?.name}</DialogTitle>
          </DialogHeader>
          {selectedGroup && (
            <div className="space-y-4">
              <div>
                <Label>Group Members ({selectedGroup.members?.length || 0})</Label>
                <ScrollArea className="h-64 border rounded-md p-2 mt-2">
                  {selectedGroup.members?.map((memberId) => {
                    const member = allUsers.find(u => u.id === memberId);
                    if (!member) return null;
                    const isCreator = memberId === selectedGroup.created_by;
                    return (
                      <div key={memberId} className="flex items-center justify-between py-2 border-b">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold text-sm">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{member.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {member.role} {isCreator && '(Admin)'}
                            </div>
                          </div>
                        </div>
                        {canManageGroup && !isCreator && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveMember(memberId)}
                          >
                            <UserMinus className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </ScrollArea>
              </div>
              {canManageGroup && (
                <div>
                  <Label>Add Members</Label>
                  <ScrollArea className="h-48 border rounded-md p-2 mt-2">
                    {allUsers.filter(u => !selectedGroup.members?.includes(u.id)).map((u) => (
                      <div key={u.id} className="flex items-center justify-between py-2 border-b">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold text-sm">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{u.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{u.role}</div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleAddMember(u.id)}
                        >
                          <UserPlus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </ScrollArea>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Full Screen Image Viewer Modal */}
      {/* {selectedImage && (
        <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95">
            <div className="relative w-full h-full flex flex-col">
              {/* Header with controls 
              <div className="absolute top-0 left-0 right-0 z-10 bg-black/70 backdrop-blur-sm p-4 flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{selectedImage.name}</p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {/* Forward Button 
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setForwardingImageMessage(selectedImage.message);
                      setShowForwardImageDialog(true);
                    }}
                    className="text-white hover:bg-white/20"
                  >
                    <Forward className="h-4 w-4 mr-2" />
                    Forward
                  </Button>
                  {/* Download Button 
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = selectedImage.url;
                      link.download = selectedImage.name;
                      link.click();
                    }}
                    className="text-white hover:bg-white/20"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  {/* Close Button 
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedImage(null)}
                    className="text-white hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Image 
              <div className="flex-1 flex h-[90vh] items-center justify-center overflow-auto p-4 pt-20">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.name}
                  className="max-w-full max-h-full object-Cover"
                  onClick={() => setSelectedImage(null)}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )} */}
      {
        selectedImage && (
          <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
            {/* max-h-[95vh] dialog ki height fix rakhega */}
            <DialogContent className="max-w-[95vw] max-h-[95vh] w-full p-0 bg-black/95 overflow-hidden border-0">
              <div className="relative w-full h-[95vh] flex flex-col">
                {/* Header - Fixed Position */}
                <div className="absolute top-0 left-0 right-0 z-20 bg-black/70 backdrop-blur-sm p-4 flex items-center justify-between">
                  <p className="text-white text-sm font-medium truncate flex-1">{selectedImage.name}</p>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setForwardingImageMessage(selectedImage.message);
                        setShowForwardImageDialog(true);
                      }}
                      className="text-white hover:bg-white/20"
                    >
                      <Forward className="h-4 w-4 mr-2" />
                      Forward
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = selectedImage.url;
                        link.download = selectedImage.name;
                        link.click();
                      }}
                      className="text-white hover:bg-white/20"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedImage(null)}
                      className="text-white hover:bg-white/50"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                    {/* <Button size="sm" variant="ghost" className="text-white" onClick={() => setSelectedImage(null)}><X className="h-4 w-4" /></Button> */}
                  </div>
                </div>

                {/* Image Container - Image ko center karne ke liye */}
                <div className="flex-1 flex items-center justify-center p-4 pt-20 overflow-hidden">
                  <img
                    src={selectedImage.url}
                    alt={selectedImage.name}
                    // Yahan `object-contain` zaroori hai taaki image cut na ho
                    className="max-w-full max-h-full object-contain"
                    onClick={(e) => e.stopPropagation()} // Dialog band na ho click karne par
                  />
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )
      }
      {/* Forward Image Dialog */}
      <Dialog open={showForwardImageDialog} onOpenChange={setShowForwardImageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Forward Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Forward to Direct Message</Label>
              <ScrollArea className="h-48 border rounded-md p-2 mt-2">
                {allUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={async () => {
                      if (!forwardingImageMessage) return;
                      try {
                        // Check if message is from group chat or DM
                        const isGroupMessage = forwardingImageMessage.stream_id;

                        if (isGroupMessage) {
                          // Forward group message to DM
                          const formData = new FormData();
                          formData.append('target_user_id', u.id);
                          await api.post(`/api/chat/messages/${forwardingImageMessage.id}/forward-to-dm`, formData);

                        } else {
                          // Forward DM to another user
                          const forwardFormData = new FormData();
                          forwardFormData.append('target_user_id', u.id);
                          await api.post(`/api/chat/dm/${forwardingImageMessage.id}/forward`, forwardFormData);
                        }
                        toast.success(`Image forwarded to ${u.name}`);
                        setShowForwardImageDialog(false);
                        setForwardingImageMessage(null);
                        setSelectedUser({
                          user_id: u.id,
                          user_name: u.name || u.nickname || 'User'
                        })
                      } catch (error) {
                        console.error('Forward error:', error);
                        toast.error('Failed to forward image');
                      }
                    }}
                    className="w-full flex items-center gap-2 p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold text-sm">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium">{u.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{u.role}</div>
                    </div>
                  </button>
                ))}
              </ScrollArea>
            </div>

            <div>
              <Label>Forward to Group</Label>
              <ScrollArea className="h-48 border rounded-md p-2 mt-2">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    onClick={async () => {
                      if (!forwardingImageMessage || !forwardingImageMessage.attachments?.[0]) return;
                      console.log("fjdnsfjn")
                      try {
                        const isGroupMessage = forwardingImageMessage.stream_id;
                        const attachment = forwardingImageMessage.attachments[0];
                        const filename = typeof attachment === 'string' ? attachment : attachment.filename;
                        const fileUrl = `${api.defaults.baseURL}/api/chat/files/${filename}`;

                        // Download the file and re-upload to group
                        const response = await fetch(fileUrl);
                        const blob = await response.blob();
                        const file = new File([blob], typeof attachment === 'string' ? attachment : (attachment.original_name || attachment.filename), { type: blob.type });

                        if (isGroupMessage) {
                          // Use forward endpoint for group messages
                          const formData = new FormData();
                          formData.append('target_stream_id', group.id);
                          formData.append('target_topic', 'General');
                          await api.post(`/api/chat/messages/${forwardingImageMessage.id}/forward`, formData);

                        } else {
                          // Forward DM image to group by sending as new message
                          const formData = new FormData();
                          formData.append('stream_id', group.id);
                          formData.append('topic', 'General');
                          formData.append('message_text', `Forwarded: ${forwardingImageMessage.message_text || ''}`);

                          formData.append('mentions', JSON.stringify([]));
                          formData.append('files', file);

                          await api.post('/api/chat/messages', formData, {
                            headers: { 'Content-Type': 'multipart/form-data' }
                          });
                        }

                        toast.success(`Image forwarded to ${group.name}`);
                        setShowForwardImageDialog(false);
                        setForwardingImageMessage(null);
                        setActiveTab("group")
                        setSelectedGroup(group);
                        setSelectedUser(null);
                        setSelectedTopic('General');
                      } catch (error) {
                        console.error('Forward error:', error);
                        toast.error('Failed to forward image to group');
                      }
                    }}
                    className="w-full flex items-center gap-2 p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                  >
                    <Hash className="h-4 w-4 text-slate-500" />
                    <div className="text-left flex-1">
                      <div className="text-sm font-medium">{group.name}</div>
                      {group.description && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{group.description}</div>
                      )}
                    </div>
                  </button>
                ))}
              </ScrollArea>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div >
  );
};

export default DirectMessagesView;
