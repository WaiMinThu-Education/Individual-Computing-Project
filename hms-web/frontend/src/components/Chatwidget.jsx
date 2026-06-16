import { useState, useRef, useEffect } from 'react'
import api from '../api'

const C = {
  primary:     '#1A73E8',
  primaryDark: '#1558B0',
  sidebar:     '#1A3C6E',
  bg:          '#EAF2FB',
  panel:       '#FFFFFF',
  text:        '#1C2B4A',
  subtext:     '#5F7FA6',
  border:      '#C5D8F0',
  userBubble:  '#1A73E8',
  aiBubble:    '#F0F6FF',
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '10px 14px' }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%', background: C.subtext,
          animation: 'hms-bounce 1.2s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
          display: 'inline-block',
        }} />
      ))}
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{
      display: 'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      marginBottom: 10,
    }}>
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%', background: C.sidebar,
          color: 'white', fontSize: 13, display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0, marginRight: 8, marginTop: 2,
        }}>🤖</div>
      )}
      <div style={{
        maxWidth: '78%',
        padding: '9px 13px',
        borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        background: isUser ? C.userBubble : C.aiBubble,
        color: isUser ? 'white' : C.text,
        fontSize: 13,
        lineHeight: 1.55,
        border: isUser ? 'none' : `1px solid ${C.border}`,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {msg.content}
      </div>
      {isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%', background: C.primary,
          color: 'white', fontSize: 13, display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0, marginLeft: 8, marginTop: 2,
        }}>👤</div>
      )}
    </div>
  )
}

const SUGGESTIONS = [
  'How many patients are registered?',
  'Which medicines are low on stock?',
  "What are today's appointments?",
  'Are there any active alerts?',
  'Show pending prescriptions',
  'List unpaid bills',
]

export default function ChatWidget() {
  const [open,    setOpen]    = useState(false)
  const [input,   setInput]   = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const bottomRef = useRef(null)
  const inputRef  = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, loading])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100)
  }, [open])

  async function send(text) {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')
    setError('')

    const userMsg = { role: 'user', content: msg }
    const nextHistory = [...history, userMsg]
    setHistory(nextHistory)
    setLoading(true)

    try {
      const res = await api.post('/ai/chat', {
        message: msg,
        history: history.slice(-10),
      })
      setHistory([...nextHistory, { role: 'assistant', content: res.data.reply }])
    } catch (e) {
      const detail = e.response?.data?.detail || 'Failed to reach AI service.'
      setError(detail)
      setHistory(h => h.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  function onKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  function clear() {
    setHistory([])
    setError('')
  }

  return (
    <>
      <style>{`
        @keyframes hms-bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
          40% { transform: scale(1); opacity: 1; }
        }
        @keyframes hms-slide-up {
          from { opacity: 0; transform: translateY(16px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .hms-chat-fab:hover { transform: scale(1.08); }
        .hms-send-btn:hover:not(:disabled) { background: #1558B0 !important; }
        .hms-suggestion:hover { background: #D6E8FA !important; }
        .hms-clear-btn:hover { color: #D32F2F !important; }
      `}</style>

      {/* Chat panel */}
      {open && (
        <div style={{
          position: 'fixed', bottom: 80, right: 24, width: 370, height: 520,
          background: C.panel, borderRadius: 18, boxShadow: '0 8px 40px rgba(26,60,110,0.22)',
          display: 'flex', flexDirection: 'column', zIndex: 2000, overflow: 'hidden',
          border: `1px solid ${C.border}`,
          animation: 'hms-slide-up 0.22s ease',
        }}>

          {/* Header */}
          <div style={{
            background: C.sidebar, padding: '14px 16px', display: 'flex',
            alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17,
              }}>🤖</div>
              <div>
                <div style={{ color: 'white', fontWeight: 'bold', fontSize: 14 }}>HMS Assistant</div>
                <div style={{ color: '#7FA8D0', fontSize: 11 }}>Powered by AI · Live hospital data</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {history.length > 0 && (
                <button className="hms-clear-btn" onClick={clear} style={{
                  background: 'none', border: 'none', color: '#7FA8D0', fontSize: 11,
                  cursor: 'pointer', padding: '4px 8px', borderRadius: 6, transition: 'color 0.15s',
                }}>Clear</button>
              )}
              <button onClick={() => setOpen(false)} style={{
                background: 'rgba(255,255,255,0.12)', border: 'none', color: 'white',
                width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', fontSize: 15,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>✕</button>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 4px', background: '#F8FBFF' }}>

            {history.length === 0 && !loading && (
              <div style={{ textAlign: 'center', paddingTop: 12 }}>
                <div style={{ fontSize: 30, marginBottom: 8 }}>🏥</div>
                <p style={{ color: C.subtext, fontSize: 13, marginBottom: 16, lineHeight: 1.5 }}>
                  Ask me about patients, stock levels,<br />appointments, bills, or anything else.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                  {SUGGESTIONS.map(s => (
                    <button key={s} className="hms-suggestion" onClick={() => send(s)} style={{
                      background: C.aiBubble, border: `1px solid ${C.border}`, borderRadius: 12,
                      padding: '5px 10px', fontSize: 11.5, color: C.primary, cursor: 'pointer',
                      transition: 'background 0.15s',
                    }}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {history.map((m, i) => <Message key={i} msg={m} />)}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', background: C.sidebar,
                  color: 'white', fontSize: 13, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', flexShrink: 0,
                }}>🤖</div>
                <div style={{
                  background: C.aiBubble, border: `1px solid ${C.border}`,
                  borderRadius: '16px 16px 16px 4px',
                }}>
                  <TypingDots />
                </div>
              </div>
            )}

            {error && (
              <div style={{
                background: '#FFF3F3', border: '1px solid #FFCDD2', borderRadius: 10,
                padding: '8px 12px', color: '#C62828', fontSize: 12, marginBottom: 10,
              }}>⚠ {error}</div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: '10px 12px', borderTop: `1px solid ${C.border}`,
            background: C.panel, flexShrink: 0, display: 'flex', gap: 8, alignItems: 'flex-end',
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Ask about patients, stock, appointments…"
              rows={1}
              style={{
                flex: 1, padding: '9px 12px', border: `1px solid ${C.border}`,
                borderRadius: 12, fontSize: 13, resize: 'none', outline: 'none',
                fontFamily: 'inherit', color: C.text, background: C.bg,
                lineHeight: 1.4, maxHeight: 90, overflowY: 'auto',
              }}
              onInput={e => {
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 90) + 'px'
              }}
            />
            <button
              className="hms-send-btn"
              onClick={() => send()}
              disabled={!input.trim() || loading}
              style={{
                background: !input.trim() || loading ? C.border : C.primary,
                border: 'none', borderRadius: 12, width: 38, height: 38,
                color: 'white', cursor: !input.trim() || loading ? 'default' : 'pointer',
                fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.15s', flexShrink: 0,
              }}
            >➤</button>
          </div>
        </div>
      )}

      {/* Floating action button */}
      <button
        className="hms-chat-fab"
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'fixed', bottom: 36, right: 24, width: 50, height: 50,
          borderRadius: '50%', background: C.sidebar, color: 'white',
          border: 'none', cursor: 'pointer', fontSize: 22, zIndex: 2000,
          boxShadow: '0 4px 18px rgba(26,60,110,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform 0.18s',
        }}
        title="AI Assistant"
      >
        {open ? '✕' : '🤖'}
      </button>
    </>
  )
}
