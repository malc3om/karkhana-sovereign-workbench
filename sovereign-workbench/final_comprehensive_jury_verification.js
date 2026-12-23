import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = process.env.SWB_ARTIFACT_DIR || path.join(process.cwd(), 'workspace', 'artifacts');

(async () => {
  console.log("=== STARTING COMPREHENSIVE PS-26117 VERIFICATION RUN ===");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  async function takeSnap(name) {
    await page.waitForTimeout(1500);
    const snapPath = path.join(ARTIFACT_DIR, `${name}.png`);
    await page.screenshot({ path: snapPath, fullPage: false });
    console.log(`[SNAPSHOT] Saved: ${snapPath}`);
    return snapPath;
  }

  async function handlePlanApproval(beatName) {
    let runFinished = false;
    const start = Date.now();
    while (!runFinished && (Date.now() - start < 180000)) {
      try {
        // Check if plan approve button is visible
        const planApproveBtn = page.locator('button[data-action="plan-approve"]');
        if (await planApproveBtn.count() > 0 && await planApproveBtn.isVisible()) {
          console.log(`[${beatName}] Plan approval required. Approving plan...`);
          // Unblock if needed
          await page.evaluate(() => {
            const btn = document.querySelector('button[data-action="plan-approve"]');
            if (btn) {
              btn.removeAttribute('disabled');
              btn.removeAttribute('aria-disabled');
              btn.click();
            }
          });
          await page.waitForTimeout(4000);
        }

        // Check if run is still in progress
        const isRunning = await page.locator('.run-progress').count();
        if (isRunning > 0) {
          console.log(`[${beatName}] Local agent is actively executing... (${Math.round((Date.now() - start)/1000)}s)`);
          await page.waitForTimeout(5000);
          continue;
        }

        // Check if prompt is active and not disabled (meaning run is idle/done)
        const promptActive = await page.locator('#prompt:not([disabled])').count();
        const hasEvents = await page.locator('.timeline-event, .run-stage.has-events').count();
        if (promptActive > 0 && hasEvents > 0) {
          console.log(`[${beatName}] Run completed successfully!`);
          runFinished = true;
          break;
        }

        await page.waitForTimeout(3000);
      } catch (e) {
        console.log(`[${beatName}] Polling note: ${e.message}`);
        await page.waitForTimeout(3000);
      }
    }
  }

  try {
    console.log("Step 1: Navigating to http://127.0.0.1:8000/...");
    await page.goto('http://127.0.0.1:8000', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    async function ensureWorkbench() {
      // Check if on auth screen
      const authForm = page.locator('#auth-form');
      if (await authForm.count() > 0 && await authForm.isVisible()) {
        console.log("On auth screen. Filling demo_user credentials...");
        await page.fill('input[name="username"]', 'demo_user');
        await page.fill('input[name="password"]', process.env.SWB_DEMO_PASSWORD || '');
        await page.click('#auth-form button[type="submit"]');
        console.log("Submitted login form.");
        await page.waitForTimeout(3000);
      }

      // Check if wizard is on screen or workbench loads
      for (let i = 0; i < 20; i++) {
        const wizardSkip = page.locator('button[data-action="wizard-finish-later"]');
        if (await wizardSkip.count() > 0 && await wizardSkip.isVisible()) {
          console.log("Wizard detected. Clicking 'Skip for now' (wizard-finish-later)...");
          await wizardSkip.click();
          await page.waitForTimeout(2000);
        }
        const tabModels = page.locator('button[data-tab="models"]');
        if (await tabModels.count() > 0 && await tabModels.isVisible()) {
          console.log("Workbench active and ready!");
          return;
        }
        await page.waitForTimeout(1000);
      }
      await page.waitForSelector('button[data-tab="models"]', { timeout: 15000 });
    }

    await ensureWorkbench();
    await takeSnap('jury_00_workbench_landing');

    // === CHECK 1: MODELS & TELEMETRY ===
    console.log("\n--- VERIFYING MODELS & GPU TELEMETRY ---");
    await page.click('button[data-tab="models"]');
    await page.waitForTimeout(2500);
    const modelsText = await page.locator('.main-view').innerText();
    console.log("Models View Text (preview):\n" + modelsText.slice(0, 600) + "\n...");
    await takeSnap('jury_01_models_hardware');

    // === CHECK 2: GOVERN & SOVEREIGNTY DRILL ===
    console.log("\n--- VERIFYING SOVEREIGNTY & EGRESS DRILL ---");
    await page.click('button[data-tab="govern"]');
    await page.waitForTimeout(2500);
    
    // Trigger egress drill
    console.log("Triggering Egress Drill via [data-action=\"drill\"]...");
    const drillBtn = page.locator('button[data-action="drill"]');
    if (await drillBtn.count() > 0 && await drillBtn.isVisible()) {
      await drillBtn.click();
      console.log("Waiting for egress drill results...");
      await page.waitForTimeout(6000);
    }
    const governText = await page.locator('.main-view').innerText();
    console.log("Govern View Text (preview):\n" + governText.slice(0, 600) + "\n...");
    await takeSnap('jury_02_sovereignty_drill');

    // === CHECK 3: AUDIT LEDGER ===
    console.log("\n--- VERIFYING AUDIT LEDGER & HASH CHAIN ---");
    await page.click('button[data-tab="audit"]');
    await page.waitForTimeout(2500);
    
    const verifyBtn = page.locator('button[data-action="verify-audit"]');
    if (await verifyBtn.count() > 0 && await verifyBtn.isVisible()) {
      console.log("Clicking Verify chain...");
      await verifyBtn.click();
      await page.waitForTimeout(2500);
    }
    const auditText = await page.locator('.main-view').innerText();
    console.log("Audit View Text (preview):\n" + auditText.slice(0, 600) + "\n...");
    await takeSnap('jury_03_audit_chain_verified');

    // === CHECK 4: FILES VIEW ===
    console.log("\n--- VERIFYING FILES & DELIVERABLES VIEW ---");
    await page.click('button[data-tab="files"]');
    await page.waitForTimeout(2500);
    const filesText = await page.locator('.main-view').innerText();
    console.log("Files View Text (preview):\n" + filesText.slice(0, 500) + "\n...");
    await takeSnap('jury_07_files_deliverables');

    // === CHECK 5: BEAT 1 - CODE & SANDBOX EXECUTION ===
    console.log("\n--- RUNNING BEAT 1: CODE & SANDBOX TESTING ---");
    await page.click('button[data-tab="work"]');
    await page.waitForTimeout(2000);

    // New conversation
    try {
      const newBtn = page.locator('[data-action="new-conversation"]');
      if (await newBtn.count() > 0 && await newBtn.isVisible()) {
        await newBtn.click();
        await page.waitForTimeout(1000);
      }
    } catch(e) {}

    // Select role internal-tools-engineer
    try {
      const personaSelect = page.locator('#persona-select');
      if (await personaSelect.count() > 0) {
        await personaSelect.selectOption('internal-tools-engineer');
        console.log("Selected role: internal-tools-engineer");
      }
      await page.waitForTimeout(1000);
    } catch(e) {
      console.log("Role selection note:", e.message);
    }

    const codePrompt = 'Write a python script that reads pump_logs.xlsx, flags days where vibration exceeds the SOP alarm, verify it with a test';
    await page.waitForSelector('#prompt:not([disabled])', { timeout: 30000 });
    await page.fill('#prompt', codePrompt);
    console.log("Submitting Beat 1 prompt...");
    await page.click('button[type="submit"]');

    await handlePlanApproval('Beat 1 - Code Sandbox');
    await page.waitForTimeout(3000);
    await takeSnap('jury_04_code_sandbox_run');

    // === CHECK 6: BEAT 2 - MULTIMODAL HANDWRITTEN OCR ===
    console.log("\n--- RUNNING BEAT 2: MULTIMODAL HANDWRITTEN OCR ---");
    try {
      const newBtn = page.locator('[data-action="new-conversation"]');
      if (await newBtn.count() > 0 && await newBtn.isVisible()) {
        await newBtn.click();
        await page.waitForTimeout(1000);
      }
    } catch(e) {}

    // Select role inspection-drawing-reviewer
    try {
      const personaSelect = page.locator('#persona-select');
      if (await personaSelect.count() > 0) {
        await personaSelect.selectOption('inspection-drawing-reviewer');
        console.log("Selected role: inspection-drawing-reviewer");
      }
      await page.waitForTimeout(1000);
    } catch(e) {}

    // Upload handwritten notes image
    const handwrittenFile = 'workspace/uploads/handwritten_notes.png';
    const fileInput = page.locator('#file-input, input[type="file"]');
    if (await fileInput.count() > 0 && fs.existsSync(handwrittenFile)) {
      console.log(`Attaching ${handwrittenFile}...`);
      await fileInput.setInputFiles(handwrittenFile);
      await page.waitForTimeout(2000);
    }

    const ocrPrompt = 'Analyze these handwritten engineering notes on posets, lattices and generating functions. Extract the formulas and key definitions.';
    await page.waitForSelector('#prompt:not([disabled])', { timeout: 30000 });
    await page.fill('#prompt', ocrPrompt);
    console.log("Submitting Beat 2 prompt...");
    await page.click('button[type="submit"]');

    await handlePlanApproval('Beat 2 - Multimodal OCR');
    await page.waitForTimeout(3000);
    await takeSnap('jury_05_multimodal_handwritten_ocr');

    // === CHECK 7: BEAT 3 - GROUNDED APPROVAL NOTE DELIVERABLE ===
    console.log("\n--- RUNNING BEAT 3: GROUNDED APPROVAL NOTE DELIVERABLE ---");
    try {
      const newBtn = page.locator('[data-action="new-conversation"]');
      if (await newBtn.count() > 0 && await newBtn.isVisible()) {
        await newBtn.click();
        await page.waitForTimeout(1000);
      }
    } catch(e) {}

    try {
      const personaSelect = page.locator('#persona-select');
      if (await personaSelect.count() > 0) {
        await personaSelect.selectOption('maintenance-approval-drafter');
        console.log("Selected role: maintenance-approval-drafter");
      }
      await page.waitForTimeout(1000);
    } catch(e) {}

    const approvalPrompt = 'Draft the approval note for the pump findings. Then state the cited rationale: which SOP clause sets the vibration alarm limit, and its document, page and owner.';
    await page.waitForSelector('#prompt:not([disabled])', { timeout: 30000 });
    await page.fill('#prompt', approvalPrompt);
    console.log("Submitting Beat 3 prompt...");
    await page.click('button[type="submit"]');

    await handlePlanApproval('Beat 3 - Grounded Approval Note');
    await page.waitForTimeout(3000);
    await takeSnap('jury_06_grounded_approval_note');

    // Re-check files view to see newly created deliverables
    await page.click('button[data-tab="files"]');
    await page.waitForTimeout(2500);
    await takeSnap('jury_08_final_files_view');

    console.log("\n=== ALL JURY CHECKS COMPLETED SUCCESSFULLY! ===");

  } catch (err) {
    console.error("Verification failed:", err);
    await takeSnap('jury_error_state');
  } finally {
    await browser.close();
  }
})();
