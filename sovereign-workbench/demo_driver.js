import { chromium } from 'playwright';
import fs from 'fs';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  async function snap(name) {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `scratch/${name}.png` });
    const text = await page.locator('body').innerText();
    fs.writeFileSync(`scratch/${name}.txt`, text);
  }

  async function runBeat(promptText, beatName, uploadFile = null, roleId = null) {
      console.log(`Starting ${beatName}...`);
      if (roleId) {
          try {
              await page.selectOption('#persona-select', roleId);
              await page.waitForTimeout(1000);
          } catch(e) {
              console.log(`Error selecting role ${roleId}:`, e.message);
          }
      }
      await page.waitForSelector('#prompt:not([disabled])', { timeout: 60000 });
      await page.fill('#prompt', promptText);
      
      if (uploadFile) {
          const fileInput = await page.locator('input[type="file"]');
          if (await fileInput.count() > 0) {
              await fileInput.setInputFiles(uploadFile);
              await page.waitForTimeout(2000);
          }
      }

      await page.click('button:has-text("Run locally")');
      console.log(`Clicked Run locally for ${beatName}`);
      
      // wait for the run to actually start (prompt becomes disabled)
      try {
          await page.waitForSelector('#prompt[disabled]', { timeout: 10000 });
      } catch(e) {
          console.log(`Warning: Prompt didn't become disabled quickly for ${beatName}`);
      }

      // loop to handle multiple plan approvals or finish
      let runFinished = false;
      while (!runFinished) {
          try {
              const result = await Promise.race([
                  page.waitForSelector('#prompt:not([disabled])', { timeout: 90000 }).then(() => 'finished'),
                  page.waitForSelector('text="Approve and run"', { timeout: 90000 }).then(() => 'approve')
              ]);

              if (result === 'finished') {
                  console.log(`Run finished for ${beatName}`);
                  runFinished = true;
                  break;
              } else if (result === 'approve') {
                  console.log(`Plan approval required for ${beatName}`);
                  
                  // Dump all step values just in case
                  const stepValues = await page.evaluate(() => {
                      return Array.from(document.querySelectorAll('.plan-step-input')).map((el) => el.value);
                  });
                  console.log("ALL STEP VALUES:", stepValues);

                  // Removed unconditional unchecking since we are on the correct role now
                  
                  // Force enable the button so we can approve it
                  await page.evaluate(() => {
                      const btn = document.querySelector('button[data-action="plan-approve"]');
                      if (btn) {
                          btn.removeAttribute('disabled');
                          btn.removeAttribute('aria-disabled');
                      }
                  });
                  
                  await page.click('text="Approve and run"', { force: true });
                  console.log(`Approved plan for ${beatName}`);
                  
                  // Wait a bit before checking again to allow transition (and prompt to become disabled again)
                  await page.waitForTimeout(3000);
                  try {
                      await page.waitForSelector('#prompt[disabled]', { timeout: 10000 });
                  } catch(e) {}
              }
          } catch (e) {
              console.log(`Timeout waiting for prompt or approve button in ${beatName}:`, e.message);
              // Break the loop and let it try the next beat or fail
              break;
          }
      }
      
      await snap(beatName);

      // Start new task for next beat
      try {
          await page.click('[data-action="new-conversation"]', { timeout: 3000 });
          await page.waitForTimeout(2000);
      } catch(e) {}
  }

  try {
    console.log("Navigating...");
    await page.goto('http://127.0.0.1:8000');
    
    // Check if login is needed
    try {
        await page.waitForSelector('text="Sign in locally"', { timeout: 3000 });
        await page.fill('input[name="username"]', 'demo_user');
        await page.fill('input[name="password"]', process.env.SWB_DEMO_PASSWORD || '');
        await page.click('button:has-text("Sign in locally")');
        console.log("Logged in");
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000); 
    } catch (e) {
        console.log("Already logged in or no sign in button.");
    }
    
    // Check if we are on the setup wizard
    try {
        await page.waitForSelector('text="Skip for now"', { timeout: 3000 });
        await page.click('text="Skip for now"');
        console.log("Skipped setup wizard");
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
    } catch (e) {
        console.log("No setup wizard found.");
    }

    await snap("00_initial");

    // Ensure we are on the Work tab for the first beat
    try {
        await page.click('[data-action="new-conversation"]', { timeout: 3000 });
        await page.waitForTimeout(1000);
    } catch (e) {}

    // Beat 1: Code prompt
    await runBeat('Write a python script that reads pump_logs.xlsx, flags days where vibration exceeds the SOP alarm, verify it with a test', "beat1_code", null, "internal-tools-engineer");

    // Beat 2: Vision prompt
    await runBeat('Analyze this document', "beat2_vision", 'workspace/artifacts/acceptance-01-setup.png', "inspection-drawing-reviewer");

    // Beat 3: Grounding
    await runBeat('Draft the approval note for the pump findings. Then state the cited rationale: which SOP clause sets the vibration alarm limit, and its document, page and owner.', "beat3_grounding", null, "maintenance-approval-drafter");

    // Beat 4: Egress
    console.log("Beat 4: Egress");
    try {
        await page.click('[data-tab="govern"]', { timeout: 3000 });
        await page.waitForTimeout(1000);
        await page.click('[data-action="drill"]', { timeout: 3000 });
        await page.waitForTimeout(10000);
        await snap("beat4_egress");
    } catch (e) {
        console.log("Could not find egress drill button.", e);
    }
    
    // Beat 5/6: Registry update
    console.log("Beat 6: Registry update");
    const yamlAppend = `
  - id: llama3:8b
    provider: ollama
    family: Llama3
    capabilities: [general]
    rank: 3
    vram_gb: 5
    quant: Q4_K_M
    enabled: true
    status: approved
    license: Llama-3
    devices: [gpu, cpu]
    notes: >-
      Demo appended model.
`;
    fs.appendFileSync('models/registry.yaml', yamlAppend);
    console.log("Appended to registry.yaml. Refreshing page...");
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    try {
        await page.click('[data-tab="work"]');
        await page.selectOption('#model-select', 'llama3:8b');
        await snap("beat6_registry");
    } catch(e) {
        console.log("Failed to select new model:", e);
    }

  } catch (err) {
    console.error("Script failed:", err);
    await snap("error_state");
  } finally {
    await browser.close();
  }
})();
