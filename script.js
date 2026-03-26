document.addEventListener('DOMContentLoaded', () => {
    const textarea = document.getElementById('tweet-textarea');
    const tweetBtn = document.getElementById('tweet-btn');
    const copyBtn = document.getElementById('copy-btn');
    const circle = document.getElementById('progress-ring-circle');
    const charCountNum = document.getElementById('char-count-num');
    const progressFillRect = document.getElementById('progress-fill-rect');
    const progressRingBorder = document.getElementById('progress-ring-border');

    let MAX_UNITS = 25000; // Always support premium limit, visuals change at 280
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;

    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = circumference;

    function countUnits(text) {
        // Use official twitter-text library identical to X backend
        if (typeof twttr !== 'undefined' && twttr.txt) {
            return twttr.txt.parseTweet(text).weightedLength;
        }

        // Fallback for missing library
        const urlRegex = /https?:\/\/[^\s]+/g;
        let processedText = text.replace(urlRegex, '12345678901234567890123'); // 23 single-byte chars

        let units = 0;
        const chars = Array.from(processedText);
        
        for (let i = 0; i < chars.length; i++) {
            const charCode = chars[i].codePointAt(0);
            if (charCode > 127) {
                units += 2;
            } else {
                units += 1;
            }
        }
        return units;
    }

    function updateUI() {
        const text = textarea.value;
        const units = countUnits(text);
        const remaining = MAX_UNITS - units;
        
        // Update Progress Ring
        const circumference = 2 * Math.PI * radius;
        circle.style.strokeDasharray = circumference;

        // Visual Switching Logic
        if (units > 280) {
            // Premium Visuals (> 280)
            progressFillRect.classList.remove('hidden');
            progressRingBorder.classList.remove('hidden');
            circle.classList.add('hidden');
            
            const premiumPercentage = Math.min(((units - 280) / (MAX_UNITS - 280)) * 100, 100);
            const fillHeight = (premiumPercentage / 100) * 24;
            
            progressFillRect.setAttribute('height', fillHeight);
            progressFillRect.setAttribute('y', 27 - fillHeight);
            circle.parentElement.style.opacity = '1';

            // Show current unit count in Premium mode (> 280)
            charCountNum.classList.remove('hidden');
            charCountNum.classList.remove('error', 'warning'); // Fix color retention bug
            charCountNum.style.position = 'static'; // Stand beside the progress ring
            charCountNum.style.marginRight = '12px';
            charCountNum.style.fontSize = '14px';
            charCountNum.innerText = units.toLocaleString();
        } else {
            // Standard Visuals (<= 280)
            progressFillRect.classList.add('hidden');
            progressRingBorder.classList.add('hidden');
            circle.classList.remove('hidden');
            
            // Revert positioning for standard view (inside circle)
            charCountNum.style.position = 'absolute';
            charCountNum.style.marginRight = '0';
            charCountNum.style.fontSize = '12px';
            
            const percentage = Math.min((units / 280) * 100, 100);
            const offset = circumference - (percentage / 100) * circumference;
            circle.style.strokeDashoffset = offset;

            // Color logic for standard
            if (units >= 280) {
                circle.style.stroke = '#f4212e';
            } else if (units >= 260) {
                circle.style.stroke = '#ffd400';
            } else {
                circle.style.stroke = '#1d9bf0';
            }

            // Hide ring if empty (X behavior)
            circle.parentElement.style.opacity = units === 0 ? '0' : '1';

            // Show number only near standard limit (280)
            if (units >= 260) {
                charCountNum.classList.remove('hidden');
                charCountNum.innerText = 280 - units;
                if (units >= 280) {
                    charCountNum.classList.add('error');
                    charCountNum.classList.remove('warning');
                } else {
                    charCountNum.classList.add('warning');
                    charCountNum.classList.remove('error');
                }
            } else {
                charCountNum.classList.add('hidden');
                charCountNum.classList.remove('error', 'warning');
            }
        }

        // Enable/Disable Tweet Button
        tweetBtn.disabled = (units === 0 || units > MAX_UNITS);

        // Enable/Disable Tweet Button
        tweetBtn.disabled = (units === 0 || units > MAX_UNITS);

        // Auto-resize textarea (respecting max-height from CSS)
        textarea.style.height = 'auto';
        const newHeight = Math.min(textarea.scrollHeight, 450);
        textarea.style.height = newHeight + 'px';
    }

    textarea.addEventListener('input', updateUI);

    // Copy to Clipboard
    copyBtn.addEventListener('click', () => {
        if (!textarea.value) return;
        
        navigator.clipboard.writeText(textarea.value).then(() => {
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> 복사 완료!';
            copyBtn.classList.add('success');
            
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
                copyBtn.classList.remove('success');
            }, 2000);
        });
    });

    // All local/API spell-check logics are removed. External speller links are used instead.

    // Auto-select text on click
    textarea.addEventListener('click', () => {
        // Optional: auto-focus or handle special click logic
    });

    // Global Shortcut for Select All (Ctrl+A or Cmd+A)
    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
            e.preventDefault();
            textarea.focus();
            textarea.select();
        }
    });

    // Emoji Picker Logic
    const emojiBtn = document.getElementById('emoji-btn');
    const emojiPicker = document.getElementById('emoji-picker');

    if (emojiBtn && emojiPicker) {
        emojiBtn.addEventListener('click', (e) => {
            e.preventDefault();
            emojiPicker.classList.toggle('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!emojiBtn.contains(e.target) && !emojiPicker.contains(e.target)) {
                emojiPicker.classList.add('hidden');
            }
        });

        emojiPicker.addEventListener('emoji-click', event => {
            const cursorPosition = textarea.selectionStart;
            const textBefore = textarea.value.substring(0, cursorPosition);
            const textAfter = textarea.value.substring(textarea.selectionEnd, textarea.value.length);
            
            textarea.value = textBefore + event.detail.unicode + textAfter;
            textarea.focus();
            const newPos = cursorPosition + event.detail.unicode.length;
            textarea.setSelectionRange(newPos, newPos);
            
            updateUI();
            emojiPicker.classList.add('hidden');
        });
    }

    // Global function for external spellers with auto-copy
    window.openExternalSpeller = (type) => {
        const text = textarea.value;
        if (!text) {
            alert("먼저 검사할 글을 작성해주세요!");
            return;
        }

        const openUrl = () => {
            let url = "";
            if (type === 'pusan') {
                url = "https://nara-speller.co.kr/speller/";
            }
            window.open(url, '_blank');
        };

        // Attempt to copy text to clipboard first
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                if (type === 'pusan') {
                    alert("본문이 클립보드에 복사되었습니다!\n\n부산대 검사기 페이지가 열리면 붙여넣기(Ctrl+V)하여 검사해 주세요.");
                }
                openUrl();
            }).catch(err => {
                console.error("복사 실패:", err);
                openUrl();
            });
        } else {
            openUrl();
        }
    };

    updateUI(); // Initial call
});
