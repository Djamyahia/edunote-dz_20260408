import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Send, ArrowLeft, Search, X, User, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { hasAdminAccess } from '../lib/impersonation';

interface Message {
  id: string;
  subject: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_id: string;
  recipient_id: string;
  sender: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
  recipient: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
  student?: {
    first_name: string;
    last_name: string;
  };
}

interface Conversation {
  otherUser: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
  lastMessage: Message;
  unreadCount: number;
  messages: Message[];
}

interface UserOption {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

type View = 'list' | 'conversation' | 'create';

export default function Messages() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('list');
  const [replyContent, setReplyContent] = useState('');
  const [sending, setSending] = useState(false);

  const [users, setUsers] = useState<UserOption[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserOption[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const [messageForm, setMessageForm] = useState({
    recipient_id: '',
    recipient_name: '',
    subject: '',
    content: ''
  });

  useEffect(() => {
    if (!yearLoading) {
      if (activeYear) {
        loadConversations();
        loadUsers();
      } else {
        setLoading(false);
      }
    }
  }, [activeYear, yearLoading]);

  useEffect(() => {
    if (userSearchQuery.trim() === '') {
      setFilteredUsers([]);
      setShowUserDropdown(false);
    } else {
      const searchLower = userSearchQuery.toLowerCase();
      const filtered = users.filter(u =>
        u.first_name.toLowerCase().includes(searchLower) ||
        u.last_name.toLowerCase().includes(searchLower) ||
        getSenderRole(u.role).toLowerCase().includes(searchLower)
      );
      setFilteredUsers(filtered.slice(0, 10));
      setShowUserDropdown(filtered.length > 0);
    }
  }, [userSearchQuery, users]);

  const getSenderRole = (role: string, subjectName?: string) => {
    switch (role) {
      case 'admin':
        return t('roles.admin');
      case 'teacher':
        return subjectName ? t('roles.teacher_of', { subject: subjectName }) : t('roles.teacher');
      case 'parent':
        return t('roles.parent');
      case 'student':
        return t('roles.student');
      default:
        return role;
    }
  };

  const loadUsers = async () => {
    try {
      let query = supabase
        .from('users')
        .select('id, first_name, last_name, role')
        .eq('school_id', school!.id)
        .neq('id', user!.id)
        .order('last_name');

      if (hasAdminAccess(user)) {
        // Admin peut envoyer à tout le monde
      } else if (user!.role === 'parent') {
        // Parents peuvent envoyer seulement à admin ou enseignants
        query = query.in('role', ['admin', 'teacher']);
      } else if (user!.role === 'teacher') {
        // Profs peuvent envoyer aux parents et admin
        query = query.in('role', ['admin', 'parent']);
      } else if (user!.role === 'student') {
        // Élèves ne peuvent envoyer à personne
        query = query.eq('id', '00000000-0000-0000-0000-000000000000');
      }

      const { data } = await query;
      setUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadConversations = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);

      const { data: messagesData, error } = await supabase
        .from('messages')
        .select(`
          id,
          sender_id,
          recipient_id,
          student_id,
          subject,
          content,
          is_read,
          created_at
        `)
        .or(`sender_id.eq.${user!.id},recipient_id.eq.${user!.id}`)
        .eq('school_year_id', activeYear.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading messages:', error);
        setConversations([]);
        setLoading(false);
        return;
      }

      const userIds = new Set<string>();
      messagesData?.forEach((msg: any) => {
        userIds.add(msg.sender_id);
        if (msg.recipient_id) userIds.add(msg.recipient_id);
      });

      const { data: usersData } = await supabase
        .from('users')
        .select('id, first_name, last_name, role')
        .in('id', Array.from(userIds));

      const usersMap = new Map(usersData?.map(u => [u.id, u]) || []);

      const conversationsMap = new Map<string, Conversation>();

      messagesData?.forEach((msg: any) => {
        const otherUserId = msg.sender_id === user!.id ? msg.recipient_id : msg.sender_id;
        const otherUser = usersMap.get(otherUserId);

        if (!otherUser) return;

        if (!conversationsMap.has(otherUserId)) {
          conversationsMap.set(otherUserId, {
            otherUser: otherUser,
            lastMessage: msg,
            unreadCount: 0,
            messages: []
          });
        }

        const conversation = conversationsMap.get(otherUserId)!;
        conversation.messages.push(msg);

        // Compter les messages non lus (reçus uniquement)
        if (msg.recipient_id === user!.id && !msg.is_read) {
          conversation.unreadCount++;
        }
      });

      // Trier les messages de chaque conversation par date
      conversationsMap.forEach(conv => {
        conv.messages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      });

      // Convertir la map en tableau et trier par dernière activité
      const conversationsArray = Array.from(conversationsMap.values())
        .sort((a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime());

      setConversations(conversationsArray);
    } catch (error) {
      console.error('Error loading conversations:', error);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setView('conversation');

    // Marquer tous les messages non lus de cette conversation comme lus
    const unreadMessages = conversation.messages.filter(
      msg => msg.recipient_id === user!.id && !msg.is_read
    );

    if (unreadMessages.length > 0) {
      await Promise.all(
        unreadMessages.map(msg =>
          supabase
            .from('messages')
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq('id', msg.id)
        )
      );

      // Rafraîchir les conversations
      await loadConversations();
    }
  };

  const handleSendReply = async () => {
    if (!selectedConversation || !replyContent.trim()) {
      alert(t('messages.alerts.enter_reply'));
      return;
    }

    try {
      setSending(true);

      // Créer un nouveau message
      if (!activeYear) {
        alert(t('common.alerts.no_active_year'));
        return;
      }

      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user!.id,
          recipient_id: selectedConversation.otherUser.id,
          subject: selectedConversation.lastMessage.subject,
          content: replyContent,
          school_year_id: activeYear.id
        });

      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: selectedConversation.otherUser.id,
        type: 'message',
        title: t('messages.notifications.new_reply_title'),
        message: t('messages.notifications.new_reply_message', { name: `${user!.first_name} ${user!.last_name}` })
      });

      setReplyContent('');
      await loadConversations();

      // Recharger la conversation actuelle
      const updatedConv = conversations.find(c => c.otherUser.id === selectedConversation.otherUser.id);
      if (updatedConv) {
        setSelectedConversation(updatedConv);
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      alert(t('messages.alerts.error_sending_reply'));
    } finally {
      setSending(false);
    }
  };

  const handleCreateMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!messageForm.recipient_id || !messageForm.subject || !messageForm.content || !activeYear) {
      alert(t('common.alerts.fill_required_fields'));
      return;
    }

    try {
      setSending(true);

      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user!.id,
          recipient_id: messageForm.recipient_id,
          school_year_id: activeYear.id,
          subject: messageForm.subject,
          content: messageForm.content
        });

      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: messageForm.recipient_id,
        type: 'message',
        title: t('messages.notifications.new_message_title'),
        message: t('messages.notifications.new_message_sent', { name: `${user!.first_name} ${user!.last_name}` })
      });

      setMessageForm({ recipient_id: '', recipient_name: '', subject: '', content: '' });
      setUserSearchQuery('');
      setView('list');
      await loadConversations();
    } catch (error) {
      console.error('Error creating message:', error);
      alert(t('messages.alerts.error_sending_message'));
    } finally {
      setSending(false);
    }
  };

  const handleBackToList = () => {
    setView('list');
    setSelectedConversation(null);
    setReplyContent('');
  };

  const handleSelectUser = (selectedUser: UserOption) => {
    setMessageForm({
      ...messageForm,
      recipient_id: selectedUser.id,
      recipient_name: `${selectedUser.first_name} ${selectedUser.last_name}`
    });
    setUserSearchQuery(`${selectedUser.first_name} ${selectedUser.last_name}`);
    setShowUserDropdown(false);
  };

  const handleClearRecipient = () => {
    setMessageForm({ ...messageForm, recipient_id: '', recipient_name: '' });
    setUserSearchQuery('');
    setFilteredUsers([]);
  };

  if (loading || yearLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-slate-600">{t('common.loading')}</div>
      </div>
    );
  }

  if (!activeYear) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
        <Clock className="h-16 w-16 text-yellow-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('schoolYear.noActiveYear')}</h2>
        <p className="text-gray-600 mb-4">{t('schoolYear.pleaseCreateYear')}</p>
        {hasAdminAccess(user) && (
          <button
            onClick={() => window.location.href = '/school-years'}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('schoolYear.manageYears')}
          </button>
        )}
      </div>
    );
  }

  if (view === 'create') {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <MessageCircle className="w-10 h-10" />
              <h1 className="text-4xl font-bold">{t('messages.new_message')}</h1>
            </div>
            <button
              onClick={handleBackToList}
              className="flex items-center space-x-2 px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-slate-100 font-bold transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>{t('common.back')}</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <form onSubmit={handleCreateMessage} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                {t('messages.form.recipient')} *
              </label>
              <div className="relative">
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={t('messages.form.search_user')}
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      onFocus={() => userSearchQuery && setShowUserDropdown(true)}
                      className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      disabled={!!messageForm.recipient_id}
                    />
                  </div>
                  {messageForm.recipient_id && (
                    <button
                      type="button"
                      onClick={handleClearRecipient}
                      className="p-2 text-slate-500 hover:text-red-600 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {showUserDropdown && filteredUsers.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {filteredUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleSelectUser(u)}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-slate-100 last:border-0"
                      >
                        <div className="font-medium text-slate-900">
                          {u.first_name} {u.last_name}
                        </div>
                        <div className="text-sm text-slate-600">
                          {getSenderRole(u.role)}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {messageForm.recipient_id && (
                  <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-medium text-blue-900">
                      {t('messages.form.recipient')}: {messageForm.recipient_name}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                {t('messages.form.subject')} *
              </label>
              <input
                type="text"
                value={messageForm.subject}
                onChange={(e) => setMessageForm({ ...messageForm, subject: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                {t('messages.form.message')} *
              </label>
              <textarea
                value={messageForm.content}
                onChange={(e) => setMessageForm({ ...messageForm, content: e.target.value })}
                rows={8}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                required
              />
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={handleBackToList}
                className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-bold transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={sending || !messageForm.recipient_id}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50 transition-colors"
              >
                <Send className="w-5 h-5" />
                <span>{sending ? t('common.sending') : t('common.send')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'conversation' && selectedConversation) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <MessageCircle className="w-10 h-10" />
              <div>
                <h1 className="text-4xl font-bold">
                  {t('messages.conversation_with')}{' '}
                  {selectedConversation.otherUser.first_name} {selectedConversation.otherUser.last_name}
                </h1>
                <p className="text-xl opacity-90 mt-1">
                  {getSenderRole(selectedConversation.otherUser.role)}
                </p>
              </div>
            </div>
            <button
              onClick={handleBackToList}
              className="flex items-center space-x-2 px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-slate-100 font-bold transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>{t('common.back')}</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
            {selectedConversation.messages.map((message, index) => {
              const isMyMessage = message.sender_id === user!.id;
              const showDate = index === 0 ||
                format(new Date(selectedConversation.messages[index - 1].created_at), 'dd/MM/yyyy') !==
                format(new Date(message.created_at), 'dd/MM/yyyy');

              return (
                <div key={message.id}>
                  {showDate && (
                    <div className="flex justify-center my-4">
                      <span className="px-4 py-1 bg-slate-100 text-slate-600 text-sm rounded-full">
                        {format(new Date(message.created_at), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] ${isMyMessage ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-900'} rounded-2xl p-4 shadow-sm`}>
                      {index === 0 || message.subject !== selectedConversation.messages[index - 1].subject ? (
                        <p className={`text-sm font-bold mb-2 ${isMyMessage ? 'text-blue-100' : 'text-slate-700'}`}>
                          {message.subject}
                        </p>
                      ) : null}
                      {message.student && (
                        <p className={`text-xs mb-2 ${isMyMessage ? 'text-blue-200' : 'text-slate-600'}`}>
                          {t('messages.regarding')}: {message.student.first_name} {message.student.last_name}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      <p className={`text-xs mt-2 ${isMyMessage ? 'text-blue-200' : 'text-slate-500'}`}>
                        {format(new Date(message.created_at), 'HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {user?.role !== 'student' && (
            <div className="p-6 border-t border-slate-200 bg-slate-50">
              <div className="flex items-end space-x-3">
                <textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={t('messages.form.your_reply')}
                  rows={3}
                  className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                />
                <button
                  onClick={handleSendReply}
                  disabled={sending || !replyContent.trim()}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50 transition-colors flex items-center space-x-2"
                >
                  <Send className="w-5 h-5" />
                  <span>{sending ? t('common.sending') : t('common.send')}</span>
                </button>
              </div>
            </div>
          )}
          {user?.role === 'student' && (
            <div className="p-6 border-t border-slate-200 bg-slate-50">
              <p className="text-center text-slate-600">{t('messages.students_cannot_send')}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MessageCircle className="w-10 h-10" />
            <div>
              <h1 className="text-4xl font-bold">{t('messages.title')}</h1>
              <p className="text-xl opacity-90">{t('messages.conversations')}</p>
            </div>
          </div>
          {user?.role !== 'student' && (
            <button
              onClick={() => setView('create')}
              className="flex items-center space-x-2 px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-slate-100 font-bold transition-colors"
            >
              <Send className="w-5 h-5" />
              <span>{t('messages.new_message')}</span>
            </button>
          )}
        </div>
      </div>

      {conversations.length > 0 ? (
        <div className="space-y-3">
          {conversations.map((conversation) => (
            <div
              key={conversation.otherUser.id}
              onClick={() => handleViewConversation(conversation)}
              className={`bg-white rounded-xl shadow-sm border-2 p-6 cursor-pointer transition-all hover:border-blue-300 hover:shadow-md ${
                conversation.unreadCount > 0 ? 'border-blue-200 bg-blue-50' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {conversation.otherUser.first_name[0]}{conversation.otherUser.last_name[0]}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className={`text-lg font-bold mb-1 ${conversation.unreadCount > 0 ? 'text-slate-900' : 'text-slate-700'}`}>
                          {conversation.otherUser.first_name} {conversation.otherUser.last_name}
                        </h3>
                        <p className="text-sm text-slate-600 mb-1">
                          {getSenderRole(conversation.otherUser.role)}
                        </p>
                        <p className={`text-sm font-medium ${conversation.unreadCount > 0 ? 'text-slate-700' : 'text-slate-500'}`}>
                          {conversation.lastMessage.subject}
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-sm text-slate-500 mb-2">
                          {format(new Date(conversation.lastMessage.created_at), 'dd/MM/yyyy HH:mm')}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white text-xs font-bold rounded-full">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className={`text-sm line-clamp-2 ${conversation.unreadCount > 0 ? 'text-slate-700' : 'text-slate-500'}`}>
                      {conversation.lastMessage.content}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <MessageCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-xl text-slate-600">{t('messages.no_messages')}</p>
          {user?.role !== 'student' && (
            <button
              onClick={() => setView('create')}
              className="mt-6 inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-colors"
            >
              <Send className="w-5 h-5" />
              <span>{t('messages.send_first_message')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
