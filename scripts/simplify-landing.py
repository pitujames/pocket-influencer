import re

file_path = r"C:\Users\GHOST\Documents\ChatGPT\CREATOR CREW\src\components\CreatorLanding.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace process section
old_process_pattern = re.compile(
    r'\{/\* SECTION: THE 4-STEP PROCESS \(HOW IT ACTUALLY WORKS\) \*/\}[\s\S]*?</section>',
    re.MULTILINE
)

new_process_section = '''{/* SECTION: THE 4-STEP PROCESS (HOW IT ACTUALLY WORKS) */}
          <section id="how-it-works" className="landing-process">
            <div className="section-head-center">
              <span className="landing-eyebrow">
                <Layers size={14} /> PRODUCTION PROCESS
              </span>
              <h2>Koi hawa-hawai baatein nahi — Yeh hai hamara seedha 4-step process</h2>
              <p>Blank idea se lekar video post hone tak, sab kuch simple aur fast:</p>
            </div>

            <div className="process-steps-row">
              <div className="process-step">
                <div className="step-badge">STEP 01</div>
                <h3>Trending Video Idea</h3>
                <p>Aapke topic par jo video abhi chal rahi hai, wahi idea milta hai. Roz-roz sochne ka headache khatam.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 02</div>
                <h3>0-3s Damdaar Hook</h3>
                <p>Pehle 3 second ki aisi opening line milti hai jo scrolling ko turant rok de, taaki log video chhod kar na jayein.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 03</div>
                <h3>Poori Script &amp; Prompter</h3>
                <p>Camera ke aage kya bolna hai, poori script tayar milti hai. Lines yaad karne ki tension nahi — phone par dekh kar 1 take mein shoot karo.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 04</div>
                <h3>Post Karo &amp; Auto-Reply</h3>
                <p>Video post karo. Comment mein jab koi link ya location maangta hai, toh bot turant unke DM mein bhej deta hai.</p>
              </div>
            </div>
          </section>'''

if old_process_pattern.search(content):
    content = old_process_pattern.sub(new_process_section, content)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: process section replaced cleanly")
else:
    print("ERROR: old process pattern not found")
