import { integrations } from './integrations.js';

export class WorkflowBuilder {
  constructor(canvasId, svgId, nodesContainerId, onNodeSelect) {
    this.canvas = document.getElementById(canvasId);
    this.svg = document.getElementById(svgId);
    this.nodesContainer = document.getElementById(nodesContainerId);
    this.onNodeSelect = onNodeSelect;

    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    
    this.isPanning = false;
    this.startX = 0;
    this.startY = 0;
    
    this.initCanvasEvents();
  }

  initCanvasEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.target.closest('.flow-node') || e.target.closest('.node-handle')) return;
      this.isPanning = true;
      this.startX = e.clientX - this.panX;
      this.startY = e.clientY - this.panY;
      this.canvas.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isPanning) {
        this.panX = e.clientX - this.startX;
        this.panY = e.clientY - this.startY;
        this.applyTransform();
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isPanning) {
        this.isPanning = false;
        this.canvas.style.cursor = 'grab';
      }
    });

    // Zooming using controls
    document.getElementById('btn-zoom-in')?.addEventListener('click', () => this.setZoom(this.zoom + 0.1));
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => this.setZoom(this.zoom - 0.1));
    document.getElementById('btn-reset-zoom')?.addEventListener('click', () => {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.applyTransform();
    });
  }

  setZoom(newZoom) {
    this.zoom = Math.max(0.5, Math.min(newZoom, 1.8));
    this.applyTransform();
  }

  applyTransform() {
    this.nodesContainer.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    this.svg.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
  }

  loadWorkflow(nodes, connections) {
    this.nodes = JSON.parse(JSON.stringify(nodes));
    this.connections = JSON.parse(JSON.stringify(connections));
    this.selectedNodeId = null;
    this.render();
  }

  clear() {
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.render();
  }

  render() {
    this.renderNodes();
    this.renderConnections();
  }

  renderNodes() {
    this.nodesContainer.innerHTML = '';
    this.nodes.forEach(node => {
      const el = document.createElement('div');
      el.className = `flow-node ${this.selectedNodeId === node.id ? 'selected' : ''}`;
      el.id = node.id;
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
      
      const integration = integrations[node.service];
      const headerColor = integration ? integration.color : '#8b5cf6';
      
      // Node internal properties preview
      let previewHtml = '';
      if (node.params) {
        const keys = Object.keys(node.params).slice(0, 2);
        keys.forEach(k => {
          previewHtml += `
            <div class="node-param-label">${k}</div>
            <div class="node-param-val">${node.params[k]}</div>
          `;
        });
      }

      el.innerHTML = `
        <div class="flow-node-header" style="border-top: 3px solid ${headerColor};">
          <i class="ph-bold ${node.icon || 'ph-gear'}" style="color: ${headerColor}"></i>
          <span>${node.name}</span>
        </div>
        <div class="flow-node-body">
          ${previewHtml || '<span style="font-size: 0.65rem; color: var(--text-muted)">Click to configure</span>'}
        </div>
        <div class="node-handles">
          ${node.type !== 'trigger' ? `<div class="node-handle node-handle-input" data-node="${node.id}"></div>` : ''}
          ${node.type !== 'action' ? `<div class="node-handle node-handle-output" data-node="${node.id}"></div>` : ''}
        </div>
      `;

      // Drag and Drop Logic
      this.makeDraggable(el, node);
      
      // Select Node on click
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectNode(node.id);
      });

      this.nodesContainer.appendChild(el);
    });
  }

  makeDraggable(el, node) {
    let nodeStartX = 0;
    let nodeStartY = 0;
    let mouseStartX = 0;
    let mouseStartY = 0;

    const onMouseDown = (e) => {
      if (e.target.closest('.node-handle')) return;
      e.preventDefault();
      e.stopPropagation();
      
      nodeStartX = node.x;
      nodeStartY = node.y;
      mouseStartX = e.clientX;
      mouseStartY = e.clientY;
      
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    };

    const onMouseMove = (e) => {
      const dx = (e.clientX - mouseStartX) / this.zoom;
      const dy = (e.clientY - mouseStartY) / this.zoom;
      
      node.x = Math.round((nodeStartX + dx) / 10) * 10; // snap to grid 10px
      node.y = Math.round((nodeStartY + dy) / 10) * 10;
      
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
      
      this.renderConnections();
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    el.addEventListener('mousedown', onMouseDown);
  }

  selectNode(nodeId) {
    this.selectedNodeId = nodeId;
    document.querySelectorAll('.flow-node').forEach(el => {
      el.classList.toggle('selected', el.id === nodeId);
    });
    const selectedNode = this.nodes.find(n => n.id === nodeId);
    if (this.onNodeSelect && selectedNode) {
      this.onNodeSelect(selectedNode);
    }
  }

  updateNodeParams(nodeId, updatedParams) {
    const node = this.nodes.find(n => n.id === nodeId);
    if (node) {
      node.params = { ...node.params, ...updatedParams };
      this.render();
    }
  }

  renderConnections() {
    this.svg.innerHTML = '';
    this.connections.forEach(conn => {
      const fromNode = this.nodes.find(n => n.id === conn.from);
      const toNode = this.nodes.find(n => n.id === conn.to);
      
      if (fromNode && toNode) {
        // Output coordinate (right side of fromNode)
        const fromX = fromNode.x + 220;
        const fromY = fromNode.y + 35;
        
        // Input coordinate (left side of toNode)
        const toX = toNode.x;
        const toY = toNode.y + 35;
        
        const controlOffset = Math.abs(toX - fromX) * 0.5;
        
        const pathData = `M ${fromX} ${fromY} C ${fromX + controlOffset} ${fromY}, ${toX - controlOffset} ${toY}, ${toX} ${toY}`;
        
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('class', 'connection-path');
        path.setAttribute('id', `conn-${conn.from}-${conn.to}`);
        
        this.svg.appendChild(path);
      }
    });
  }
}
