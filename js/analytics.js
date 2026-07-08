let successChartInstance = null;
let loadChartInstance = null;

export function initAnalytics() {
  const successCtx = document.getElementById('successChart')?.getContext('2d');
  const loadCtx = document.getElementById('loadChart')?.getContext('2d');

  if (!successCtx || !loadCtx) return;

  // Chart styling defaults
  Chart.defaults.color = '#9ca3af';
  Chart.defaults.font.family = "'Inter', sans-serif";

  // Line Chart: Successful Runs Over Time
  successChartInstance = new Chart(successCtx, {
    type: 'line',
    data: {
      labels: ['10am', '11am', '12pm', '1pm', '2pm', '3pm', '4pm'],
      datasets: [{
        label: 'Runs',
        data: [142, 210, 180, 290, 340, 310, 405],
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.4,
        fill: true,
        borderWidth: 2,
        pointBackgroundColor: '#8b5cf6'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { grid: { color: '#242936' } },
        y: { grid: { color: '#242936' } }
      }
    }
  });

  // Doughnut Chart: API Load Distribution
  loadChartInstance = new Chart(loadCtx, {
    type: 'doughnut',
    data: {
      labels: ['Stripe', 'OpenAI', 'Slack', 'Gmail', 'HubSpot'],
      datasets: [{
        data: [35, 25, 20, 15, 5],
        backgroundColor: ['#635bff', '#10a37f', '#4a154b', '#ea4335', '#ff7a59'],
        borderWidth: 1,
        borderColor: '#14161f'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            font: { size: 10 }
          }
        }
      }
    }
  });
}

// Dynamically increment analytics values when simulations run
export function recordSimulationRun(nodes) {
  if (!successChartInstance || !loadChartInstance) return;

  // Add a run to the success chart line data
  const dataList = successChartInstance.data.datasets[0].data;
  dataList[dataList.length - 1] += 1;
  successChartInstance.update();

  // Increment load distribution for service types in the active flow
  nodes.forEach(node => {
    const serviceLabelMap = {
      stripe: 0,
      openai: 1,
      slack: 2,
      gmail: 3,
      hubspot: 4
    };
    
    const index = serviceLabelMap[node.service];
    if (index !== undefined) {
      loadChartInstance.data.datasets[0].data[index] += 1;
    }
  });
  
  loadChartInstance.update();
}
