import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, MessageSquarePlus, Send, Sparkles, Trash2 } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { useCurrentAirQuality } from '../hooks/useAirQuality';
import { apiRequest } from '../lib/apiClient';
import { SafeMarkdown } from '../components/common/SafeMarkdown';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

const SUGGESTED_QUESTIONS = [
  'Is it safe to exercise outdoors today?',
  'Should I open my windows?',
  'How can I protect my family from winter smog?',
  'What is PM2.5?',
  'Why is pollution increasing?',
  'How can I reduce pollution during my commute?',
  "Explain today's air quality in simple language.",
];

export default function AiAssistantPage() {
  const { location } = useLocationContext();
  const aqQuery = useCurrentAirQuality(location);
  const qc = useQueryClient();

  const [activeConversationId, setActiveConversationId] = useState(null);
  const [draft, setDraft] = useState('');
  const [localMessages, setLocalMessages] = useState([]);

  const convosQuery = useQuery({
    queryKey: ['ai', 'conversations'],
    queryFn: () => apiRequest('/ai/conversations'),
  });

  const detailQuery = useQuery({
    queryKey: ['ai', 'conversation', activeConversationId],
    queryFn: () => apiRequest(`/ai/conversations/${activeConversationId}/messages`),
    enabled: Boolean(activeConversationId),
  });

  const sendMutation = useMutation({
    mutationFn: (messageText) =>
      apiRequest('/ai/chat', {
        method: 'POST',
        body: {
          conversationId: activeConversationId,
          message: messageText,
          lat: location.latitude,
          lon: location.longitude,
          locationName: location.name,
        },
      }),
    onSuccess: (data) => {
      setActiveConversationId(data.conversation.id);
      setLocalMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      qc.invalidateQueries({ queryKey: ['ai', 'conversations'] });
      qc.invalidateQueries({ queryKey: ['ai', 'conversation', data.conversation.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiRequest(`/ai/conversations/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setActiveConversationId(null);
      setLocalMessages([]);
      qc.invalidateQueries({ queryKey: ['ai', 'conversations'] });
    },
  });

  const displayedMessages = activeConversationId && detailQuery.data?.messages
    ? detailQuery.data.messages
    : localMessages;

  const handleSend = (text) => {
    const trimmed = (text ?? draft).trim();
    if (!trimmed || sendMutation.isPending) return;
    if (!text) setDraft('');
    sendMutation.mutate(trimmed);
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setLocalMessages([]);
    sendMutation.reset();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Conversational Intelligence"
        title="Ask AirPilot AI"
        subtitle={`Context-aware environmental assistant grounded in ${location.name} (CPCB AQI: ${aqQuery.data?.primary?.aqi ?? '...'}).`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleNewChat}>
              <MessageSquarePlus className="h-4 w-4" />
              New Chat
            </Button>
            {activeConversationId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => deleteMutation.mutate(activeConversationId)}
                disabled={deleteMutation.isPending}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
                Clear Chat
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-4">
        {/* Conversation History Sidebar */}
        <Card className="lg:col-span-1 h-fit">
          <CardContent className="p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Chat History</p>
            {convosQuery.isLoading ? (
              <p className="text-xs text-slate-400">Loading history...</p>
            ) : (convosQuery.data?.conversations || []).length === 0 ? (
              <p className="text-xs text-slate-500">No saved conversations yet.</p>
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {convosQuery.data.conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveConversationId(c.id);
                      setLocalMessages([]);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs transition-all cursor-pointer ${
                      activeConversationId === c.id
                        ? 'bg-gradient-to-r from-[#167D8D] to-[#126977] text-white font-semibold shadow-xs'
                        : 'hover:bg-[#F2F7FA] text-[#0B2239]'
                    }`}
                  >
                    <p className="truncate">{c.title}</p>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Chat Thread */}
        <Card className="lg:col-span-3 flex flex-col min-h-[560px]">
          <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-4 overflow-y-auto max-h-[470px] pr-1">
              {displayedMessages.length === 0 && (
                <div className="space-y-5 py-6">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B2239] to-[#167D8D] text-white shadow-sm">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#0B2239]">How can AirPilot help today?</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ask anything about outdoor safety, windows, winter smog, PM2.5, or green commutes.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-[#F2F7FA] px-3 py-2 text-xs font-medium text-[#0B2239] hover:border-[#167D8D] hover:bg-white transition-all cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3 text-[#167D8D] shrink-0" />
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {displayedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-2xs ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#0B2239] to-[#123B5B] text-white'
                        : 'bg-[#F2F7FA]/90 border border-slate-200/80 text-[#0B2239]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="leading-relaxed">{msg.content}</p>
                    ) : (
                      <div className="space-y-2.5">
                        <SafeMarkdown content={msg.content} />
                        {msg.structured_response?.dataConfidenceNote && (
                          <div className="border-t border-slate-200/80 pt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-500">
                              {msg.structured_response.dataConfidenceNote}
                            </span>
                            <Badge tone={msg.structured_response.aiAvailable ? 'teal' : 'neutral'}>
                              {msg.structured_response.aiAvailable ? 'Gemini AI' : 'Fallback Engine'}
                            </Badge>
                          </div>
                        )}
                        {Array.isArray(msg.structured_response?.suggestedFollowUps) && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {msg.structured_response.suggestedFollowUps.map((f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => handleSend(f)}
                                className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-[#167D8D] hover:border-[#167D8D] hover:bg-[#F2F7FA] transition-colors cursor-pointer"
                              >
                                {f}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sendMutation.isPending && (
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#F2F7FA] px-3.5 py-2 text-xs font-medium text-[#167D8D]">
                  <span className="h-2 w-2 rounded-full bg-[#167D8D] animate-ping" />
                  AirPilot AI is analyzing current air quality...
                </div>
              )}
              {sendMutation.isError && (
                <Alert tone="error">{sendMutation.error?.message || 'Unable to send message.'}</Alert>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2 border-t border-slate-100 pt-3.5"
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about exercise safety, windows, PM2.5, or commutes..."
                maxLength={1500}
              />
              <Button type="submit" disabled={!draft.trim() || sendMutation.isPending}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
