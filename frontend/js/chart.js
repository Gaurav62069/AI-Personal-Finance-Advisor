

const chartCanvas = document.getElementById('expense-chart')?.getContext('2d');
let myChart; // This variable will hold our chart instance

/**
 * Renders or updates the pie chart with new data.
 * @param {Array<object>} transactions - The array of all transactions.
 */
export function renderChart(transactions) {
    if (!chartCanvas) return;

    // Aggregate data using absolute values for the chart
    const categoryTotals = transactions.reduce((acc, transaction) => {
        const { category, amount } = transaction;
        if (!acc[category]) {
            acc[category] = 0;
        }
        // Use absolute amount so both income and expenses are positive for the chart
        acc[category] += Math.abs(amount); 
        return acc;
    }, {});

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    // --- ✨ FINAL FIX: Logic to make 'Income' always green ---
    const defaultColors = ['#BB86FC', '#68D391', '#CF6679', '#FFD700', '#3700B3'];
    const incomeColor = '#03DAC5'; // A specific green color for Income

    let colorIndex = 0;
    const backgroundColors = labels.map(label => {
        // If the label is 'Income', use the fixed green color.
        if (label === 'Income') {
            return incomeColor;
        }
        // Otherwise, use the next color from the default list.
        return defaultColors[colorIndex++ % defaultColors.length];
    });
    // --- End of Final Fix ---


    // Destroy the old chart if it exists
    if (myChart) {
        myChart.destroy();
    }

    // Create a new chart
    myChart = new Chart(chartCanvas, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                label: 'Breakdown by Category',
                data: data,
                backgroundColor: backgroundColors, // Use the new dynamic color array
                borderColor: '#1E1E1E',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top', labels: { color: '#E0E0E0' } }
            }
        }
    });
}