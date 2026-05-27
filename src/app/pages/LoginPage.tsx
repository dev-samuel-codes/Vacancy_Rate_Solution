import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useAuth } from '../components/AuthProvider';

type Tab = 'login' | 'signup';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [tab, setTab] = useState<Tab>('login');
  const [showPw, setShowPw] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', email: '', password: '', confirm: '' });

  const updateLogin = (field: keyof typeof loginForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setLoginForm((f) => ({ ...f, [field]: e.target.value }));

  const updateSignup = (field: keyof typeof signupForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSignupForm((f) => ({ ...f, [field]: e.target.value }));

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginForm.email && loginForm.password) {
      login();
      navigate('/startup');
    }
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (signupForm.name && signupForm.email && signupForm.password && signupForm.password === signupForm.confirm) {
      login();
      navigate('/startup');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20 flex items-center justify-center">
      <div className="w-full max-w-md mx-4">
        <div className="bg-card border border-border/50 rounded-2xl p-8 shadow-lg">

          {/* Brand */}
          <div className="text-center mb-7">
            <h1 className="text-2xl font-bold text-foreground mb-1">동네채움</h1>
            <p className="text-sm text-muted-foreground">공실 상가 원인 분석 플랫폼</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-secondary/50 rounded-xl p-1 mb-6">
            {(['login', 'signup'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  tab === t
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t === 'login' ? '로그인' : '회원가입'}
              </button>
            ))}
          </div>

          {tab === 'login' ? (
            <form className="space-y-4" onSubmit={handleLogin}>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="이메일"
                  className="pl-9 rounded-xl"
                  value={loginForm.email}
                  onChange={updateLogin('email')}
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPw ? 'text' : 'password'}
                  placeholder="비밀번호"
                  className="pl-9 pr-10 rounded-xl"
                  value={loginForm.password}
                  onChange={updateLogin('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <Button type="submit" className="w-full rounded-xl">로그인</Button>
              <p className="text-center text-xs text-muted-foreground">
                아직 계정이 없으신가요?{' '}
                <button type="button" onClick={() => setTab('signup')} className="text-primary hover:underline">
                  회원가입
                </button>
              </p>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handleSignup}>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="이름"
                  className="pl-9 rounded-xl"
                  value={signupForm.name}
                  onChange={updateSignup('name')}
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="이메일"
                  className="pl-9 rounded-xl"
                  value={signupForm.email}
                  onChange={updateSignup('email')}
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPw ? 'text' : 'password'}
                  placeholder="비밀번호"
                  className="pl-9 pr-10 rounded-xl"
                  value={signupForm.password}
                  onChange={updateSignup('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPw ? 'text' : 'password'}
                  placeholder="비밀번호 확인"
                  className="pl-9 rounded-xl"
                  value={signupForm.confirm}
                  onChange={updateSignup('confirm')}
                />
              </div>
              <Button type="submit" className="w-full rounded-xl">회원가입</Button>
              <p className="text-center text-xs text-muted-foreground">
                이미 계정이 있으신가요?{' '}
                <button type="button" onClick={() => setTab('login')} className="text-primary hover:underline">
                  로그인
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
