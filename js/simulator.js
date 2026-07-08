export class WorkflowSimulator {
  constructor(logsContainerId, stateTextId) {
    this.logsContainer = document.getElementById(logsContainerId);
    this.stateText = document.getElementById(stateTextId);
    this.isRunning = false;
    this.timer = null;
  }

  log(message, type = "info") {
    const line = document.createElement("div");
    line.className = `log-line ${type}`;
    line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    this.logsContainer.appendChild(line);
    this.logsContainer.scrollTop = this.logsContainer.scrollHeight;
  }

  clearLogs() {
    this.logsContainer.innerHTML = "";
    this.log("Console initialized. Ready to simulate workflows.", "system");
  }

  async run(nodes, connections) {
    if (this.isRunning) return Promise.resolve();
    this.isRunning = true;
    this.clearLogs();
    this._resolveRun = null;
    const promise = new Promise((resolve, reject) => {
      this._resolveRun = resolve;
      this._rejectRun = reject;
    });
    
    this.stateText.textContent = "Simulation running...";
    const indicator = document.querySelector(".status-indicator .status-dot");
    indicator.className = "status-dot id-running";

    // Find trigger nodes (nodes with type === 'trigger')
    const triggerNodes = nodes.filter(n => n.type === "trigger");
    
    if (triggerNodes.length === 0) {
      this.log("Error: Workflow must contain at least one Trigger node.", "error");
      this.finish(false);
      return;
    }

    // Traverse DAG
    // Reset all nodes state
    document.querySelectorAll(".flow-node").forEach(el => {
      el.classList.remove("running", "success", "error");
    });
    document.querySelectorAll(".connection-path").forEach(el => {
      el.classList.remove("running", "success");
    });

    try {
      for (const trigger of triggerNodes) {
        await this.executeNode(trigger, nodes, connections);
      }
      this.finish(true);
    } catch (err) {
      this.log(`Simulation stopped due to error: ${err.message}`, "error");
      this.finish(false);
    }

    return promise;
  }

  async executeNode(node, nodes, connections) {
    const nodeEl = document.getElementById(node.id);
    if (nodeEl) nodeEl.classList.add("running");
    
    this.log(`Initiating step: ${node.name} (${node.service.toUpperCase()})`, "running");
    
    // Simulate API network latency
    const delay = node.type === "ai" ? 2200 : 1200;
    await new Promise(resolve => setTimeout(resolve, delay));
    
    if (nodeEl) {
      nodeEl.classList.remove("running");
      nodeEl.classList.add("success");
    }
    
    // Produce mock outputs
    const mockOutput = this.getMockOutput(node);
    this.log(`Step ${node.name} completed successfully. Output payload:\n${JSON.stringify(mockOutput, null, 2)}`, "success");

    // Find outgoing connections
    const outgoing = connections.filter(c => c.from === node.id);
    
    for (const conn of outgoing) {
      const pathEl = document.getElementById(`conn-${conn.from}-${conn.to}`);
      if (pathEl) pathEl.classList.add("success");
      
      const targetNode = nodes.find(n => n.id === conn.to);
      if (targetNode) {
        await this.executeNode(targetNode, nodes, connections);
      }
    }
  }

  getMockOutput(node) {
    switch (node.service) {
      case "stripe":
        return {
          id: "ch_3Mv8sB2eZvKYlo2C",
          amount: 49.00,
          currency: "usd",
          customer_name: "Sarah Jenkins",
          customer_email: "sarah.j@example.com",
          description: "Platflow Pro Plan - Monthly Subscription"
        };
      case "openai":
        return {
          sentiment: "Positive",
          summary: "User purchased Pro subscription. Customer sentiment is highly positive based on quick payment conversion.",
          suggested_response: "Thank customer and offer access to custom workspace documentation."
        };
      case "gmail":
        return {
          message_id: "msg_9872164a8d",
          recipient: node.params.to || "recipient@email.com",
          subject: node.params.subject || "No Subject",
          status: "DELIVERED"
        };
      case "slack":
        return {
          channel: node.params.channel || "#general",
          timestamp: new Date().toISOString(),
          status: "POST_SUCCESSFUL"
        };
      case "github":
        return {
          issue_number: 142,
          title: "Critical layout shift on canvas load",
          reporter: "dev_john",
          status: "TRIGGER_RECEIVED"
        };
      case "hubspot":
        return {
          contact_id: "hs_99824",
          email: "lead_user@company.com",
          pipeline_status: "New Lead Created"
        };
      default:
        return { status: "OK", timestamp: new Date().toISOString() };
    }
  }

  finish(isSuccess) {
    this.isRunning = false;
    const indicator = document.querySelector(".status-indicator .status-dot");
    if (isSuccess) {
      this.stateText.textContent = "Simulation completed";
      indicator.className = "status-dot id-success";
      this.log("Workflow simulation finished successfully. All API payloads routed.", "success");
      if (this._resolveRun) this._resolveRun();
    } else {
      this.stateText.textContent = "Simulation failed";
      indicator.className = "status-dot id-error";
      if (this._rejectRun) this._rejectRun(new Error('Simulation failed'));
    }
  }
}
