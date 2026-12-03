    // Stage 3: Concept Backpack (3x3)
    function renderStage3() {
      return `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-xs font-extrabold text-[#D96B43]">حقيبة المفاهيم · 02</span>
              <h2 class="text-xl font-extrabold text-[#0F3D3E]">9 بطاقات أساسية في الكسور العادية</h2>
            </div>
            <span class="px-3 py-1 rounded-full bg-[#E6F4EE] text-xs font-extrabold text-[#1E7E5C]">${state.openedCards.size} من 9 مكتشفة</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            ${CONCEPTS.map(c => {
              const opened = state.openedCards.has(c.id);
              return `
                <div class="flex flex-col gap-2">
                <button onclick="openConceptCard(${c.id})" class="text-right rounded-2xl p-4 border transition-all flex flex-col justify-between min-h-[155px] ${
                  opened
                    ? 'bg-[#E6F4EE] border-[#1E7E5C] shadow-sm'
                    : 'bg-white border-[#E6E1D6] hover:border-[#148080] hover:bg-[#FAF8F3]'
                }">
                  <div class="flex items-center justify-between w-full mb-2">
                    <span class="font-extrabold text-sm text-[#0F3D3E]">${c.title}</span>
                    <span class="text-sm font-extrabold ${opened ? 'text-[#1E7E5C]' : 'text-[#9CA3AF]'}">${opened ? '✓' : '؟'}</span>
                  </div>
                  ${opened ? `
                    <div class="space-y-2 w-full">
                      <div class="flex items-center gap-3">
                        ${renderPieSVG(Math.min(c.num, c.den), c.den, 52, '#148080')}
                        <span class="text-base font-extrabold text-[#0F3D3E]">${fracHTML(c.num, c.den)}</span>
                      </div>
                      <p class="text-xs text-[#1F2937] leading-relaxed">${c.text}</p>
                    </div>
                  ` : `
                    <div class="my-auto text-center w-full py-4 text-xs font-bold text-[#148080]">انقر لكشف المفهوم</div>
                  `}
                </button>
                ${opened ? `<button data-concept-audio="${c.id}" onclick="playConceptAudio(${c.id})" aria-label="استماع إلى ${c.title}" aria-pressed="false" class="px-3 py-2 rounded-xl bg-[#FEF9C3] border border-[#FDE047] text-xs font-bold text-[#854D0E] hover:bg-[#FEF08A]">🔊 استماع</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function openConceptCard(id) {
      playClickSound();
      state.openedCards.add(id);
      if (state.openedCards.size === CONCEPTS.length) {
        if (!state.stars.has('concepts')) {
          playSuccessSound();
          showToast('أحسنت! فتحت جميع المفاهيم وحصلت على نجمة ⭐');
        }
        markTaskComplete(3, 'concepts');
      }
      renderStage();
      updateChrome();
      if (!access.manualAudio) playConceptAudio(id);
    }

