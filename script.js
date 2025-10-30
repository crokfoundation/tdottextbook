document.addEventListener('DOMContentLoaded', () => {
    // --- Supabase & API Configuration ---
    const SUPABASE_URL = 'https://qodcomzcdbdppucdsqgb.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvZGNvbXpjZGJkcHB1Y2RzcWdiIiwicm9sZSI6ImFub24iLCJpYXQ6MTc1MTY4MDE2NiwiZXhwIjoyMDY3MjU2MTY2fQ.5J745IPuN4XlaDX5wtDVUy67aH7LSqYGDy2KrCYqVgI';
    // 경고: 서비스 키를 클라이언트 사이드에서 사용하는 것은 매우 위험합니다.
    // 이 코드는 프로토타이핑 목적으로만 사용되어야 합니다.
    // API 키 오류가 발생했다면, 다음을 확인해주세요:
    // 1. 키가 정확히 복사되었는지 (공백이나 오타 없음).
    // 2. Supabase 프로젝트 설정에서 해당 키가 유효한지.
    // 3. 네트워크 연결에 문제가 없는지.
    // 4. (고급) Supabase RLS 정책이 서비스 키 사용을 방해하지 않는지 (서비스 키는 RLS를 우회해야 하지만, 간혹 설정 문제로 발생할 수 있습니다).
    const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvZGNvbXpjZGJkcHB1Y2RzcWdiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTY4MDE2NiwiZXhwIjoyMDY3MjU2MTY2fQ.lfNDBefdZmZbaoSiUe6hNgdqRmPMvjEs20jhhiEUROI';
    
    const openRouterApiKey = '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'; // 실제 키는 보안을 위해 서버 측에서 관리해야 합니다.
    const supabase = self.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    // 서비스 키를 사용한 어드민 클라이언트는 필요한 경우에만 제한적으로 사용해야 합니다.
    const supabaseAdmin = self.supabase.createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // --- Element Selectors ---
    const promptForm = document.getElementById('prompt-form');
    const loadingPopup = document.getElementById('loading-popup');
    const previewFrame = document.getElementById('preview-frame');
    const publishButton = document.getElementById('publish-button');
    const publishPopup = document.getElementById('publish-popup');
    const dbLoadingPopup = document.getElementById('db-loading-popup');
    const publishLinkPopup = document.getElementById('publish-link-popup');
    const publishedSiteLink = document.getElementById('published-site-link');

    // --- Page Specific Logic ---
    if (window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) {
        handleIndexPage();
    } else if (window.location.pathname.endsWith('created.html')) {
        handleCreatedPage();
    }

    // --- INDEX PAGE: Handle prompt submission ---
    function handleIndexPage() {
        if (!promptForm) return;
        promptForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const userInput = document.getElementById('prompt-input').value;
            if (!userInput) return;

            showPopup(loadingPopup);

            try {
                const systemPrompt = `You are an expert web developer. Based on the user's request, create a complete, single-file HTML website. The entire output must be only the raw HTML code, starting with <!DOCTYPE html>. Do not include any explanation, comments, or markdown formatting like \
\
\
html. Just provide the pure HTML code.`;

                const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${openRouterApiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: 'openai/gpt-oss-20b:free',
                        messages: [
                            { role: 'system', content: systemPrompt },
                            { role: 'user', content: userInput }
                        ]
                    })
                });

                if (!response.ok) {
                    throw new Error(`API error: ${response.statusText}`);
                }

                const data = await response.json();
                const generatedHtml = data.choices[0].message.content;
                
                // Store the generated HTML and switch pages
                localStorage.setItem('generatedHtmlContent', generatedHtml);
                window.location.href = 'created.html';

            } catch (error) {
                console.error('Error generating website:', error);
                alert('웹사이트 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
            } finally {
                hidePopup(loadingPopup);
            }
        });
    }

    // --- CREATED PAGE: Display preview and handle publishing ---
    function handleCreatedPage() {
        const generatedHtml = localStorage.getItem('generatedHtmlContent');
        if (generatedHtml && previewFrame) {
            previewFrame.srcdoc = generatedHtml;
        } else if(!generatedHtml) {
            previewFrame.srcdoc = '<html><body><h1>생성된 콘텐츠가 없습니다.</h1><p>홈페이지로 돌아가 사이트를 생성해주세요.</p><a href="index.html">홈으로 가기</a></body></html>';
        }

        if (publishButton) {
            publishButton.addEventListener('click', () => showPopup(publishPopup));
        }
        
        setupPublishModalListeners(generatedHtml);

        // Close button for publish link popup
        publishLinkPopup?.querySelector('.close-popup-btn')?.addEventListener('click', () => hidePopup(publishLinkPopup));
    }

    // --- Publish Modal Logic ---
    function setupPublishModalListeners(htmlContent) {
        const closeBtn = publishPopup?.querySelector('.close-popup-btn');
        const netlifyBtn = document.getElementById('netlify-publish-btn');
        const downloadBtn = document.getElementById('download-html-btn');
        const nzPublishBtn = document.getElementById('nz-publish-btn');

        closeBtn?.addEventListener('click', () => hidePopup(publishPopup));
        netlifyBtn?.addEventListener('click', () => {
            downloadHtml(htmlContent, 'index.html');
            window.open('https://app.netlify.com/start', '_blank');
        });
        downloadBtn?.addEventListener('click', () => downloadHtml(htmlContent, 'index.html'));
        nzPublishBtn?.addEventListener('click', () => publishToSupabase(htmlContent));
    }

    // --- Helper Functions ---
    function showPopup(popup) {
        if (popup) popup.style.display = 'flex';
    }

    function hidePopup(popup) {
        if (popup) popup.style.display = 'none';
    }

    function downloadHtml(html, filename) {
        const blob = new Blob([html], { type: 'text/html' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(a.href);
    }

    function generateRandomCode(length = 8) {
        let result = '';
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        const charactersLength = characters.length;
        for (let i = 0; i < length; i++) {
            result += characters.charAt(Math.floor(Math.random() * charactersLength));
        }
        return result;
    }

    async function publishToSupabase(htmlContent) {
        hidePopup(publishPopup);
        showPopup(dbLoadingPopup);

        try {
            const randomCode = generateRandomCode(10); // 최소 8글자 이상, 여기서는 10글자로 생성

            const { data, error } = await supabaseAdmin
                .from('generated_sites')
                .insert([{ content: htmlContent, random_code: randomCode }])
                .select();

            if (error) {
                throw error;
            }

            console.log('Published to Supabase:', data);
            alert('사이트가 성공적으로 NZPublish에 등록되었습니다!');

            // 공개 링크 팝업 표시
            const hostDomain = 'your-domain.com'; // 실제 호스팅 도메인으로 변경해야 합니다.
            const publishedLink = `https://${hostDomain}/nzpublish/${randomCode}`;
            publishedSiteLink.href = publishedLink;
            publishedSiteLink.textContent = publishedLink;
            hidePopup(dbLoadingPopup);
            showPopup(publishLinkPopup);

        } catch (error) {
            console.error('Error publishing to Supabase:', error);
            alert(`DB 등록 중 오류가 발생했습니다: ${error.message}`);
        } finally {
            // dbLoadingPopup은 성공 시 publishLinkPopup이 닫고, 실패 시 여기서 닫음
            if (dbLoadingPopup.style.display !== 'none') {
                hidePopup(dbLoadingPopup);
            }
        }
    }
});