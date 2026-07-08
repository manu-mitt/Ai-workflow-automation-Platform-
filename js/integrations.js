export const integrations = {
  stripe: {
    name: "Stripe",
    color: "#635bff",
    icon: "ph-credit-card",
    status: "connected",
    fields: [
      { name: "event", label: "Webhook Event", type: "select", options: ["charge.succeeded", "customer.created", "invoice.payment_failed"] },
      { name: "testMode", label: "Sandbox Mode", type: "select", options: ["true", "false"] }
    ]
  },
  gmail: {
    name: "Gmail",
    color: "#ea4335",
    icon: "ph-envelope",
    status: "connected",
    fields: [
      { name: "to", label: "Recipient Email Address", type: "text", placeholder: "customer@email.com or {{trigger.email}}" },
      { name: "subject", label: "Email Subject Line", type: "text" },
      { name: "body", label: "Message Body (Rich Text)", type: "textarea" }
    ]
  },
  slack: {
    name: "Slack",
    color: "#4a154b",
    icon: "ph-slack-logo",
    status: "connected",
    fields: [
      { name: "channel", label: "Slack Channel Name", type: "text", placeholder: "#sales-alerts" },
      { name: "message", label: "Text Block Message", type: "textarea", placeholder: "Input message body..." }
    ]
  },
  openai: {
    name: "OpenAI GPT-4",
    color: "#10a37f",
    icon: "ph-brain",
    status: "connected",
    fields: [
      { name: "prompt", label: "System Prompt Context", type: "textarea" },
      { name: "temperature", label: "Temperature (Creativity)", type: "select", options: ["0.2 (focused)", "0.5 (balanced)", "0.7 (creative)", "1.0 (random)"] }
    ]
  },
  github: {
    name: "GitHub",
    color: "#24292e",
    icon: "ph-github-logo",
    status: "disconnected",
    fields: [
      { name: "repo", label: "Target Repository Path", type: "text", placeholder: "owner/repo" },
      { name: "event", label: "Listen Trigger Event", type: "select", options: ["Issues Opened", "Pull Request", "Repository Star"] }
    ]
  },
  hubspot: {
    name: "HubSpot",
    color: "#ff7a59",
    icon: "ph-user-list",
    status: "connected",
    fields: [
      { name: "trigger_event", label: "Contact Action", type: "select", options: ["new_contact", "deal_closed", "ticket_created"] },
      { name: "list_id", label: "List Association", type: "text" }
    ]
  }
};
export function renderIntegrations(container, onStatusChange) {
  container.innerHTML = "";
  Object.keys(integrations).forEach(key => {
    const integration = integrations[key];
    const card = document.createElement("div");
    card.className = "integration-item";
    
    card.innerHTML = `
      <div class="integration-meta">
        <div class="integration-icon" style="background-color: ${integration.color}">
          <i class="ph-bold ${integration.icon}"></i>
        </div>
        <div>
          <div style="font-weight: 600;">${integration.name}</div>
        </div>
      </div>
      <div class="integration-status cursor-pointer" data-id="${key}">
        <span class="status-dot ${integration.status}"></span>
        <span>${integration.status === "connected" ? "Connected" : "Connect"}</span>
      </div>
    `;
    
    // Toggle connection status on click
    card.querySelector(".integration-status").addEventListener("click", () => {
      integration.status = integration.status === "connected" ? "disconnected" : "connected";
      renderIntegrations(container, onStatusChange);
      if (onStatusChange) onStatusChange(key, integration.status);
    });
    
    container.appendChild(card);
  });
}
