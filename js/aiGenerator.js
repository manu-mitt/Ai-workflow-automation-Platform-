export function parsePromptToWorkflow(promptText) {
  const text = promptText.toLowerCase();
  
  const nodes = [];
  const connections = [];
  
  let currentX = 100;
  let currentY = 200;
  
  // 1. Detect Trigger
  let triggerNode = null;
  if (text.includes("stripe") || text.includes("payment") || text.includes("charge")) {
    triggerNode = {
      id: "stripe_trig",
      type: "trigger",
      service: "stripe",
      name: "Stripe Payment",
      x: currentX,
      y: currentY,
      icon: "ph-credit-card",
      params: { event: "charge.succeeded", testMode: "true" }
    };
  } else if (text.includes("github") || text.includes("issue") || text.includes("commit")) {
    triggerNode = {
      id: "github_trig",
      type: "trigger",
      service: "github",
      name: "GitHub Issue",
      x: currentX,
      y: currentY,
      icon: "ph-github-logo",
      params: { repo: "my-project", event: "Issues Opened" }
    };
  } else {
    // Default fallback to HubSpot lead
    triggerNode = {
      id: "hubspot_trig",
      type: "trigger",
      service: "hubspot",
      name: "HubSpot Lead",
      x: currentX,
      y: currentY,
      icon: "ph-user-plus",
      params: { trigger_event: "new_contact", list_id: "all_leads" }
    };
  }
  nodes.push(triggerNode);
  
  // Move cursor right
  currentX += 280;
  
  // 2. Detect AI/LLM intermediary processing
  let aiNode = null;
  if (text.includes("translate") || text.includes("sentiment") || text.includes("ai") || text.includes("openai") || text.includes("gpt") || text.includes("summarize") || text.includes("analyze")) {
    let customPrompt = "Summarize trigger payload.";
    if (text.includes("translate")) {
      customPrompt = "Translate payload content to English.";
    } else if (text.includes("sentiment")) {
      customPrompt = "Analyze sentiment of the payload and recommend next steps.";
    }
    
    aiNode = {
      id: "ai_process",
      type: "ai",
      service: "openai",
      name: "AI Prompt Engine",
      x: currentX,
      y: currentY,
      icon: "ph-brain",
      params: { prompt: customPrompt, temperature: "0.7" }
    };
    nodes.push(aiNode);
    connections.push({ from: triggerNode.id, to: aiNode.id });
    currentX += 280;
  }
  
  // 3. Detect Actions
  const actionTargets = [];
  if (text.includes("slack") || text.includes("notify") || text.includes("message")) {
    actionTargets.push({
      id: "slack_alert",
      type: "action",
      service: "slack",
      name: "Slack Alert",
      icon: "ph-slack-logo",
      params: { channel: "#general", message: "AI Alert: Done processing!" }
    });
  }
  
  if (text.includes("gmail") || text.includes("email") || text.includes("send")) {
    actionTargets.push({
      id: "gmail_response",
      type: "action",
      service: "gmail",
      name: "Gmail Response",
      icon: "ph-envelope",
      params: { to: "customer@domain.com", subject: "Automated Follow Up", body: "Hello, this is an automated response." }
    });
  }
  
  if (text.includes("hubspot") && triggerNode.service !== "hubspot") {
    actionTargets.push({
      id: "hubspot_sync",
      type: "action",
      service: "hubspot",
      name: "Sync HubSpot",
      icon: "ph-user-list",
      params: { trigger_event: "ticket_created", list_id: "newsletter_leads" }
    });
  }
  
  // If no action matched, add a default email action
  if (actionTargets.length === 0) {
    actionTargets.push({
      id: "gmail_response",
      type: "action",
      service: "gmail",
      name: "Gmail Auto-reply",
      icon: "ph-envelope",
      params: { to: "customer@domain.com", subject: "Automated Follow Up", body: "Hello, this is an automated response." }
    });
  }
  
  // Arrange multiple actions vertically
  const startY = currentY - ((actionTargets.length - 1) * 100);
  actionTargets.forEach((action, index) => {
    action.x = currentX;
    action.y = startY + (index * 200);
    nodes.push(action);
    
    // Connect from last node (either AI or Trigger)
    const fromId = aiNode ? aiNode.id : triggerNode.id;
    connections.push({ from: fromId, to: action.id });
  });
  
  return { nodes, connections };
}
