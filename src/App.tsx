import { useState, useEffect } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'

declare global {
    interface Window {
        Kakao: any;
    }
}

interface VillainResult {
    title: string;
    factBomb: string;
    rank: string;
}

const MBTI_LIST = [
    'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
    'ISTP', 'ISFP', 'INFP', 'INTP',
    'ESTP', 'ESFP', 'ENFP', 'ENTP',
    'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'
].sort();

export default function App() {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<VillainResult | null>(null);
    const [formData, setFormData] = useState({
        mbti: '',
        worry: '',
        mistake: ''
    });

    const handleShare = (type: 'twitter' | 'copy' | 'native') => {
        if (!result) return;

        const shareText = `[나의 빌런 칭호: ${result.title}]\n\n${result.factBomb}\n\n👉 내 안의 빌런 찾으러 가기`;
        // 현재 접속 중인 URL (Vercel 배포 후에는 해당 도메인으로 자동 적용됨)
        const shareUrl = window.location.href;

        if (type === 'twitter') {
            const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
            window.open(twitterUrl, '_blank');
        }
        else if (type === 'copy') {
            navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
            alert("팩폭 메시지가 복사되었습니다! 카톡 단톡방에 던져보세요.");
        }
        else if (type === 'native') {
            if (navigator.share) {
                navigator.share({
                    title: 'AI 빌런 생성기',
                    text: shareText,
                    url: shareUrl,
                }).catch(console.error);
            } else {
                alert("이 브라우저에서는 공유하기를 지원하지 않습니다. 링크 복사를 이용해 주세요.");
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Gemini API 초기화 (Vite 환경변수 불러오기)
            const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
            if (!apiKey) throw new Error("API 키가 없습니다.");

            const genAI = new GoogleGenerativeAI(apiKey);
            // 최신 모델인 gemini-2.5-flash 사용 (빠르고 저렴함)
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

            // 2. 가스라이팅(?) 프롬프트 작성
            const prompt = `
        너는 세상에서 가장 냉소적이고 욕설로 유명해진 빌런 점술가야.
        사용자의 정보:
        - MBTI: ${formData.mbti}
        - 요즘 고민: ${formData.worry}
        - 최근 멍청한 짓: ${formData.mistake}

        위 정보를 바탕으로 아주 기분 나쁘지만 반박할 수 없는 팩트폭행을 해줘.
        사용자의 MBTI에 맞춤형으로 대상자의 MBTI가 들으면 열받는 유형의 단어나 문장을 작성해.
        전혀 위로 같은건 해주지말고 상대방 기분 나쁘게 하는거에만 집중하고 적날하게 욕설을 써도 좋아.
        반드시 아래 JSON 형식으로만 대답해. 마크다운 코드블록(백틱 3개) 기호는 절대 포함하지 말고, 오직 중괄호 {} 로 시작하는 순수 JSON 텍스트만 출력해.
        {
          "title": "창의적인 빌런 칭호 (예: 침대 위의 게으른 파괴자)",
          "factBomb": "뼈 때리는 팩트폭행 내용 (3~4문장)",
          "rank": "빌런 등급 (SSS, SS, S, A, B, C 중 하나)"
        }
      `;

      // 3. API 호출
      const aiResult = await model.generateContent(prompt);
      const responseText = aiResult.response.text();
      
      // 4. JSON 파싱 및 상태 업데이트 (가끔 AI가 마크다운을 붙일 때를 대비한 안전장치)
      const cleanJson = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
            const parsedData = JSON.parse(cleanJson);

            setResult(parsedData);

        } catch (error) {
            console.error("API 호출 에러:", error);
            alert("팩트폭행을 준비하다가 AI가 파업했습니다. 다시 시도해주세요!");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (window.Kakao && !window.Kakao.isInitialized()) {
            window.Kakao.init(import.meta.env.VITE_KAKAO_APP_KEY);
        }
    }, []);

    const shareToKakao = () => {
        if (!result || !window.Kakao) return;

        // Vercel 배포 전 로컬 테스트용 명시적 도메인 (끝에 슬래시 없음)
        const targetUrl = 'http://localhost:5173';

        window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
                title: `[나의 빌런 칭호: ${result.title}]`,
                description: result.factBomb,
                imageUrl: 'https://images.unsplash.com/photo-1618331835717-801e976710b2?q=80&w=800&auto=format&fit=crop',
                link: {
                    mobileWebUrl: targetUrl,
                    webUrl: targetUrl,
                },
            },
            buttons: [
                {
                    title: '내 안의 빌런 깨우기',
                    link: {
                        mobileWebUrl: targetUrl,
                        webUrl: targetUrl,
                    },
                },
            ],
        });
    };

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 font-sans">
            {/* Header */}
            <header className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-2 bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent">
                    VILLAIN PERSONA
                </h1>
                <p className="text-zinc-500 font-medium uppercase tracking-widest text-sm">AI 팩트폭행</p>
            </header>

            <main className="w-full max-w-md bg-zinc-900/50 border border-zinc-800 p-8 rounded-3xl backdrop-blur-xl shadow-2xl">
                {!result ? (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-400 uppercase ml-1">당신의 MBTI</label>
                            <div className="relative">
                                <select
                                    required
                                    className="w-full bg-zinc-800/50 border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all appearance-none cursor-pointer text-zinc-200"
                                    onChange={(e) => setFormData({...formData, mbti: e.target.value})}
                                    defaultValue=""
                                >
                                    <option value="" disabled>유형을 선택하세요</option>
                                    {MBTI_LIST.map((mbti) => (
                                        <option key={mbti} value={mbti} className="bg-zinc-900 text-zinc-200">
                                            {mbti}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                                    <svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                        <path d="M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z"/>
                                    </svg>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-400 uppercase ml-1">요즘 최대 고민</label>
                            <textarea
                                required
                                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all h-24 resize-none"
                                placeholder="가장 머리 아픈 일을 적으세요"
                                onChange={(e) => setFormData({...formData, worry: e.target.value})}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-400 uppercase ml-1">최근에 한 가장 멍청한 짓</label>
                            <input
                                required
                                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all"
                                placeholder="뼈 때리기 좋은 재료를 주세요"
                                onChange={(e) => setFormData({...formData, mistake: e.target.value})}
                            />
                        </div>

                        <button
                            disabled={loading}
                            className="w-full bg-zinc-100 text-zinc-950 font-bold py-4 rounded-xl hover:bg-pink-500 hover:text-white transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "당신의 인생을 분석 중..." : "팩트폭행 당하기"}
                        </button>
                    </form>
                ) : (
                    <div className="text-center animate-in fade-in zoom-in duration-500">
                        <div className="inline-block px-3 py-1 bg-pink-500/10 border border-pink-500/20 rounded-full text-pink-500 text-xs font-bold mb-4">
                            RANK {result.rank}
                        </div>
                        <h2 className="text-2xl font-bold mb-6 leading-tight italic">"{result.title}"</h2>
                        <div className="bg-zinc-800/30 p-6 rounded-2xl border border-zinc-700/50 mb-8">
                            <p className="text-zinc-300 leading-relaxed break-keep">
                                {result.factBomb}
                            </p>
                        </div>

                        {/* 공유하기 섹션 */}
                        <div className="mb-10">
                            <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-4">
                                친구에게 공유하기
                            </p>
                            <div className="flex justify-center gap-4">
                                {/* 카카오톡 공유 버튼 (원형) */}
                                <button
                                    onClick={shareToKakao}
                                    className="flex items-center justify-center w-12 h-12 bg-[#FEE500]/90 hover:bg-[#FEE500] text-black rounded-full transition-all shadow-lg shadow-yellow-500/20 hover:scale-105 active:scale-95"
                                    aria-label="카카오톡으로 공유하기"
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                        <path d="M12 3c-5.523 0-10 3.52-10 7.864 0 2.836 1.83 5.316 4.606 6.643l-1.047 3.985c-.067.25.216.443.434.283l4.636-3.14c.446.06 .906.093 1.371.093 5.523 0 10-3.52 10-7.864C22 6.52 17.523 3 12 3z"/>
                                    </svg>
                                </button>

                                {/* X (트위터) 공유 (원형) */}
                                <button
                                    onClick={() => handleShare('twitter')}
                                    className="flex items-center justify-center w-12 h-12 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-full transition-all hover:scale-105 active:scale-95"
                                    aria-label="X(트위터)로 공유하기"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                                        <path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865l8.875 11.633Z"/>
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <button
                            onClick={() => setResult(null)}
                            className="text-zinc-500 hover:text-zinc-100 text-sm font-medium transition-colors underline underline-offset-4"
                        >
                            다시 물어보기
                        </button>
                    </div>
                )}
            </main>

            <footer className="mt-12 text-zinc-600 text-[10px] uppercase tracking-[0.2em]">
                © 2026 Villain Persona AI. All rights reserved.
            </footer>
        </div>
    )
}