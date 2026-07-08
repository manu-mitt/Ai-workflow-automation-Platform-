import { templates } from './templates.js';
import { integrations, renderIntegrations } from './integrations.js';
import { WorkflowBuilder } from './workflowBuilder.js';
import { parsePromptToWorkflow } from './aiGenerator.js';
import { WorkflowSimulator } from './simulator.js';
import { initAnalytics, recordSimulationRun } from './analytics.js';

document.addEventListener('DOMContentLoaded', () => {
  const templatesContainer = document.getElementById('templates-container');
  const integrationsContainer = document.getElementById('integrations-container');
  const btnRunSimulation = document.getElementById('btn-run-simulation');
  const btnNewFlow = document.getElementById('btn-new-flow');
  const btnGenerateFlow = document.getElementById('btn-generate-flow');
  const aiPromptInput = document.getElementById('ai-prompt-input');
  
  const nodeConfigDrawer = document.getElementById('node-config-drawer');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');
  const btnSaveNode = document.getElementById('btn-save-node');
  const drawerNodeTitle = document.getElementById('drawer-node-title');
  const drawerNodeFields = document.getElementById('drawer-node-fields');
  
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  
  let currentWorkflow = null;
  let activeNodeEditing = null;

  // Initialize Simulator
  const simulator = new WorkflowSimulator('logs-container', 'simulator-state-text');
  simulator.clearLogs();

  // Initialize Charts after first render
  setTimeout(() => initAnalytics(), 300);

  // Tab switching logic
  const tabConsole = document.getElementById('tab-console');
  const tabAnalytics = document.getElementById('tab-analytics');
  const paneConsole = document.getElementById('pane-console');
  const paneAnalytics = document.getElementById('pane-analytics');

  tabConsole.addEventListener('click', () => {
    tabConsole.classList.add('active');
    tabAnalytics.classList.remove('active');
    paneConsole.classList.add('active');
    paneAnalytics.classList.remove('active');
  });

  tabAnalytics.addEventListener('click', () => {
    tabAnalytics.classList.add('active');
    tabConsole.classList.remove('active');
    paneAnalytics.classList.add('active');
    paneConsole.classList.remove('active');
  });

  // Initialize Workflow Builder
  const builder = new WorkflowBuilder(
    'workflow-canvas',
    'canvas-connections',
    'nodes-container',
    (selectedNode) => {
      openNodeConfig(selectedNode);
    }
  );

  // Load Integrations list
  renderIntegrations(integrationsContainer, (key, newStatus) => {
    showToast(`${integrations[key].name} integration is now ${newStatus}`);
  });

  // Render Template Cards
  templates.forEach(tpl => {
    const card = document.createElement('div');
    card.className = 'template-card';
    card.innerHTML = `
      <div class="template-card-title">${tpl.name}</div>
      <div class="template-card-desc">${tpl.description}</div>
    `;
    card.addEventListener('click', () => {
      document.querySelectorAll('.template-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      loadTemplate(tpl);
    });
    templatesContainer.appendChild(card);
  });

  // Load standard template on startup
  if (templates.length > 0) {
    loadTemplate(templates[0]);
    templatesContainer.firstElementChild.classList.add('active');
  }

  function loadTemplate(tpl) {
    currentWorkflow = JSON.parse(JSON.stringify(tpl));
    document.getElementById('current-flow-name').textContent = currentWorkflow.name;
    document.getElementById('current-flow-status').textContent = "Active";
    builder.loadWorkflow(currentWorkflow.nodes, currentWorkflow.connections);
    showToast(`Loaded Template: ${currentWorkflow.name}`);
    closeDrawer();
  }

  // Toast helper
  function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  // AI Prompt Flow Generator
  btnGenerateFlow.addEventListener('click', () => {
    const prompt = aiPromptInput.value.trim();
    if (!prompt) {
      showToast("Please write something in the prompt box first!");
      return;
    }
    
    // Parse the input text to extract workflow nodes
    const generated = parsePromptToWorkflow(prompt);
    
    currentWorkflow = {
      id: "ai-generated-flow",
      name: "AI Generated Automation Flow",
      nodes: generated.nodes,
      connections: generated.connections
    };
    
    document.getElementById('current-flow-name').textContent = currentWorkflow.name;
    document.getElementById('current-flow-status').textContent = "AI Generated";
    builder.loadWorkflow(currentWorkflow.nodes, currentWorkflow.connections);
    
    showToast("✨ AI successfully designed your workflow canvas!");
    aiPromptInput.value = "";
  });

  // Clear Canvas Button
  btnNewFlow.addEventListener('click', () => {
    builder.clear();
    currentWorkflow = { id: 'custom', name: 'Custom Workflow', nodes: [], connections: [] };
    document.getElementById('current-flow-name').textContent = "Custom Workflow";
    document.getElementById('current-flow-status').textContent = "Draft";
    showToast("Canvas cleared. Start by using templates or AI prompt.");
    closeDrawer();
  });

  // Run Simulation Button
  btnRunSimulation.addEventListener('click', () => {
    if (!currentWorkflow || builder.nodes.length === 0) {
      showToast("No active workflow to execute!");
      return;
    }
    // Sync current node states back from builder coords
    currentWorkflow.nodes = builder.nodes;
    simulator.run(currentWorkflow.nodes, currentWorkflow.connections).then(() => {
      recordSimulationRun(currentWorkflow.nodes);
    });
  });

  // Open Drawer for configuring node settings
  function openNodeConfig(node) {
    activeNodeEditing = node;
    drawerNodeTitle.textContent = node.name;
    drawerNodeFields.innerHTML = "";

    const config = integrations[node.service];
    if (!config) {
      drawerNodeFields.innerHTML = "<p>No custom config available.</p>";
      return;
    }

    config.fields.forEach(field => {
      const group = document.createElement('div');
      group.className = 'form-group';
      
      const currentVal = node.params ? (node.params[field.name] || "") : "";
      
      let inputHtml = "";
      if (field.type === 'select') {
        const optionsHtml = field.options.map(opt => `<option value="${opt}" ${opt === currentVal ? 'selected' : ''}>${opt}</option>`).join('');
        inputHtml = `<select id="field-${field.name}">${optionsHtml}</select>`;
      } else if (field.type === 'textarea') {
        inputHtml = `<textarea id="field-${field.name}" rows="4">${currentVal}</textarea>`;
      } else {
        inputHtml = `<input type="text" id="field-${field.name}" value="${currentVal}" placeholder="${field.placeholder || ''}">`;
      }

      group.innerHTML = `
        <label for="field-${field.name}">${field.label}</label>
        ${inputHtml}
      `;
      drawerNodeFields.appendChild(group);
    });

    nodeConfigDrawer.classList.add('open');
  }

  function closeDrawer() {
    nodeConfigDrawer.classList.remove('open');
    activeNodeEditing = null;
  }

  // Save Node Settings
  btnSaveNode.addEventListener('click', () => {
    if (!activeNodeEditing) return;
    
    const config = integrations[activeNodeEditing.service];
    if (config) {
      const updatedParams = {};
      config.fields.forEach(field => {
        const el = document.getElementById(`field-${field.name}`);
        if (el) {
          updatedParams[field.name] = el.value;
        }
      });
      builder.updateNodeParams(activeNodeEditing.id, updatedParams);
      showToast(`Saved parameters for ${activeNodeEditing.name}`);
    }
    
    closeDrawer();
  });

  // Close Drawer Event
  btnCloseDrawer.addEventListener('click', closeDrawer);
  document.getElementById('btn-sim-reset').addEventListener('click', () => {
    simulator.clearLogs();
  });
});
