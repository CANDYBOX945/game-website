// games/tutorial.js - 遊戲教學小動畫模組（支援跳過與記住已看過）
(function () {
    const STYLE_ID = 'game-hub-tutorial-style';

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .gh-tut-backdrop {
                position: fixed;
                inset: 0;
                background: rgba(2, 6, 23, 0.82);
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                z-index: 9999;
                opacity: 0;
                transition: opacity 0.2s ease;
            }
            .gh-tut-backdrop.show {
                opacity: 1;
            }
            .gh-tut-modal {
                width: 100%;
                max-width: 440px;
                background: #1e293b;
                color: #f8fafc;
                border: 1px solid rgba(56, 189, 248, 0.35);
                border-radius: 16px;
                padding: 1.4rem;
                box-shadow: 0 20px 45px rgba(0, 0, 0, 0.6);
                display: flex;
                flex-direction: column;
                gap: 1rem;
                transform: translateY(10px) scale(0.98);
                transition: transform 0.22s ease;
            }
            .gh-tut-backdrop.show .gh-tut-modal {
                transform: translateY(0) scale(1);
            }
            .gh-tut-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.5rem;
            }
            .gh-tut-title {
                font-size: 1.25rem;
                font-weight: 800;
                color: #38bdf8;
                margin: 0;
            }
            .gh-tut-skip-top {
                background: transparent;
                color: #94a3b8;
                border: 1px solid rgba(148, 163, 184, 0.3);
                border-radius: 8px;
                padding: 0.32rem 0.7rem;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.15s;
            }
            .gh-tut-skip-top:hover {
                color: #f8fafc;
                border-color: #38bdf8;
                background: rgba(56, 189, 248, 0.12);
            }
            .gh-tut-stage {
                background: #090d16;
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                height: 150px;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                overflow: hidden;
            }
            .gh-tut-steps {
                list-style: none;
                display: flex;
                flex-direction: column;
                gap: 0.45rem;
                font-size: 0.92rem;
                color: #cbd5e1;
                padding: 0;
                margin: 0;
            }
            .gh-tut-steps li {
                display: flex;
                align-items: flex-start;
                gap: 0.5rem;
                line-height: 1.45;
            }
            .gh-tut-badge {
                background: rgba(56, 189, 248, 0.16);
                color: #38bdf8;
                border-radius: 6px;
                padding: 0.05rem 0.45rem;
                font-size: 0.78rem;
                font-weight: 700;
                flex-shrink: 0;
                margin-top: 0.1rem;
            }
            .gh-tut-footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
                flex-wrap: wrap;
                padding-top: 0.35rem;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
            }
            .gh-tut-check {
                display: flex;
                align-items: center;
                gap: 0.45rem;
                font-size: 0.85rem;
                color: #94a3b8;
                cursor: pointer;
                user-select: none;
            }
            .gh-tut-check input {
                accent-color: #38bdf8;
                width: 15px;
                height: 15px;
                cursor: pointer;
            }
            .gh-tut-actions {
                display: flex;
                gap: 0.5rem;
            }
            .gh-tut-btn-secondary {
                background: #334155;
                color: #f8fafc;
                border: none;
                border-radius: 8px;
                padding: 0.52rem 0.95rem;
                font-size: 0.88rem;
                font-weight: 700;
                cursor: pointer;
            }
            .gh-tut-btn-secondary:hover {
                background: #475569;
            }
            .gh-tut-btn-primary {
                background: #38bdf8;
                color: #0f172a;
                border: none;
                border-radius: 8px;
                padding: 0.52rem 1.15rem;
                font-size: 0.88rem;
                font-weight: 800;
                cursor: pointer;
            }
            .gh-tut-btn-primary:hover {
                background: #7dd3fc;
            }

            /* 內建小動畫 */
            @keyframes ghJumpAnim {
                0%, 100% { transform: translateY(22px); }
                45% { transform: translateY(-24px); }
            }
            @keyframes ghPulseKey {
                0%, 100% { transform: scale(1); box-shadow: 0 0 0 rgba(56, 189, 248, 0); }
                45% { transform: scale(0.92); box-shadow: 0 0 14px rgba(56, 189, 248, 0.55); }
            }
            @keyframes ghTapAnim {
                0%, 100% { transform: scale(1); opacity: 0.9; }
                50% { transform: scale(0.82); opacity: 1; }
            }
            .gh-anim-jump-group {
                display: flex;
                align-items: center;
                gap: 1.4rem;
            }
            .gh-anim-actor {
                font-size: 2.5rem;
                animation: ghJumpAnim 1.25s ease-in-out infinite;
            }
            .gh-anim-key {
                background: #1e293b;
                border: 2px solid #38bdf8;
                color: #f8fafc;
                padding: 0.45rem 0.8rem;
                border-radius: 8px;
                font-weight: 800;
                font-size: 0.85rem;
                animation: ghPulseKey 1.25s ease-in-out infinite;
            }
            .gh-anim-tap {
                font-size: 2.6rem;
                animation: ghTapAnim 1.1s ease-in-out infinite;
            }
        `;
        document.head.appendChild(style);
    }

    const PRESET_ANIMATIONS = {
        jump: `
            <div class="gh-anim-jump-group">
                <div class="gh-anim-key">SPACE / ↑</div>
                <div class="gh-anim-actor">🦖</div>
            </div>
        `,
        flap: `
            <div class="gh-anim-jump-group">
                <div class="gh-anim-key">點擊 / ↑</div>
                <div class="gh-anim-actor">🐦</div>
            </div>
        `,
        move: `
            <div class="gh-anim-jump-group">
                <div class="gh-anim-key">WASD / 方向鍵</div>
                <div class="gh-anim-actor">🐍</div>
            </div>
        `,
        tap: `
            <div class="gh-anim-tap">👆 💥 🐹</div>
        `,
        dice: `
            <div class="gh-anim-jump-group">
                <div class="gh-anim-key">← → / ↑ 旋轉</div>
                <div class="gh-anim-actor">🎲</div>
            </div>
        `
    };

    function storageKey(gameId) {
        return `gameHubTutorialSeen_${gameId}`;
    }

    function hasSeen(gameId) {
        return localStorage.getItem(storageKey(gameId)) === 'true';
    }

    function setSeen(gameId, seen) {
        localStorage.setItem(storageKey(gameId), String(Boolean(seen)));
    }

    function open({
        gameId,
        title = '玩法教學',
        animationType = 'jump',
        customAnimationHtml = '',
        steps = [],
        onClose = null
    }) {
        injectStyles();

        const existing = document.querySelector('.gh-tut-backdrop');
        if (existing) existing.remove();

        const backdrop = document.createElement('div');
        backdrop.className = 'gh-tut-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');

        const stageHtml = customAnimationHtml || PRESET_ANIMATIONS[animationType] || PRESET_ANIMATIONS.jump;
        const stepsHtml = steps
            .map((step, i) => `<li><span class="gh-tut-badge">步驟 ${i + 1}</span><span>${step}</span></li>`)
            .join('');

        backdrop.innerHTML = `
            <div class="gh-tut-modal">
                <div class="gh-tut-header">
                    <h2 class="gh-tut-title">🎬 ${title}</h2>
                    <button type="button" class="gh-tut-skip-top" data-action="skip">跳過教學</button>
                </div>
                <div class="gh-tut-stage">${stageHtml}</div>
                <ul class="gh-tut-steps">${stepsHtml}</ul>
                <div class="gh-tut-footer">
                    <label class="gh-tut-check">
                        <input type="checkbox" id="ghTutDontShow" ${gameId && hasSeen(gameId) ? 'checked' : ''}>
                        <span>看過了，下次自動跳過</span>
                    </label>
                    <div class="gh-tut-actions">
                        <button type="button" class="gh-tut-btn-secondary" data-action="skip">跳過</button>
                        <button type="button" class="gh-tut-btn-primary" data-action="start">我知道了</button>
                    </div>
                </div>
            </div>
        `;

        const dontShowCheckbox = backdrop.querySelector('#ghTutDontShow');

        function closeModal() {
            if (gameId && dontShowCheckbox && dontShowCheckbox.checked) {
                setSeen(gameId, true);
            }
            document.removeEventListener('keydown', onKeyDown);
            backdrop.classList.remove('show');
            setTimeout(() => {
                backdrop.remove();
                if (typeof onClose === 'function') onClose();
            }, 180);
        }

        function onKeyDown(e) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeModal();
            }
        }

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                closeModal();
                return;
            }
            const actionBtn = e.target.closest('[data-action]');
            if (!actionBtn) return;
            const act = actionBtn.getAttribute('data-action');
            if (act === 'skip') {
                // 按「跳過」時，若未特別勾選也不強制寫入；勾選了則記住下次跳過
                closeModal();
            } else if (act === 'start') {
                if (gameId && dontShowCheckbox && !dontShowCheckbox.checked) {
                    // 正常看完點「我知道了」也可記住已看過，或交由勾選決定
                    setSeen(gameId, true);
                }
                closeModal();
            }
        });

        document.addEventListener('keydown', onKeyDown);
        document.body.appendChild(backdrop);
        requestAnimationFrame(() => backdrop.classList.add('show'));
    }

    function init(options) {
        const { gameId, autoShow = true } = options || {};
        if (!autoShow) return;
        if (gameId && hasSeen(gameId)) return;
        open(options);
    }

    window.GameTutorial = {
        init,
        open,
        hasSeen,
        setSeen
    };
})();