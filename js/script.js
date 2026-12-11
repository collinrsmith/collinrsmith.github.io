const svg = d3.select("#chart");
const W = 850, H = 450;
const margin = { top: 30, right: 35, bottom: 65, left: 75 };
const innerW = W - margin.left - margin.right;
const innerH = H - margin.top - margin.bottom;

const g = svg.append("g")
  .attr("transform",
    `translate(${margin.left},${margin.top})`);

const x = d3.scaleLinear()
  .domain([0, 2]).range([0, innerW]);

const y = d3.scaleLinear()
  .domain([0, 4.5]).range([innerH, 0]);

const f = x => x * x;
const exactArea = 8 / 3;

const xAxis = g.append("g")
  .attr("transform", `translate(0,${innerH})`);

const yAxis = g.append("g");

const xGrid = g.append("g").attr("class", "grid");
const yGrid = g.append("g").attr("class", "grid");

xGrid.call(d3.axisBottom(x).tickSize(innerH).tickFormat(""));
yGrid.call(d3.axisLeft(y).tickSize(-innerW).tickFormat(""));

xAxis.call(d3.axisBottom(x));
yAxis.call(d3.axisLeft(y));

g.append("text")
  .attr("x", innerW / 2)
  .attr("y", innerH + 48)
  .attr("fill", "#cbd5e1")
  .attr("text-anchor", "middle")
  .text("x");

g.append("text")
  .attr("transform", "rotate(-90)")
  .attr("x", -innerH / 2)
  .attr("y", -50)
  .attr("fill", "#cbd5e1")
  .attr("text-anchor", "middle")
  .text("f(x)");

const curve = d3.range(0, 2.01, 0.01)
  .map(v => ({ x: v, y: f(v) }));

const line = d3.line()
  .x(d => x(d.x))
  .y(d => y(d.y))
  .curve(d3.curveMonotoneX);

const area = d3.area()
  .x(d => x(d.x))
  .y0(y(0))
  .y1(d => y(d.y))
  .curve(d3.curveMonotoneX);

// Continuous area beneath the curve
g.append("path")
  .datum(curve)
  .attr("d", area)
  .attr("fill", "#38bdf8")
  .attr("opacity", 0.10);

// Riemann rectangles
const rectangles = g.append("g");

// Function curve, drawn on top
g.append("path")
  .datum(curve)
  .attr("d", line)
  .attr("fill", "none")
  .attr("stroke", "#38bdf8")
  .attr("stroke-width", 4);

// Curve label
// g.append("text")
//   .attr("x",x(1.65))
//   .attr("y",y(f(1.65))-16)
//   .attr("fill","#7dd3fc")
//   .attr("font-size",16)
//   .text("f(x) = x²");

// Vertical endpoint markers
const markers = g.append("g");

markers.selectAll("line")
  .data([0, 2])
  .join("line")
  .attr("x1", d => x(d))
  .attr("x2", d => x(d))
  .attr("y1", 0)
  .attr("y2", innerH)
  .attr("stroke", "#64748b")
  .attr("stroke-dasharray", "5 5");

// Rectangle tooltip
const tooltip = g.append("text")
  .attr("fill", "white")
  .attr("font-size", 13)
  .style("opacity", 0);

function render() {
  const n = +document.getElementById("count").value;
  const method = document.getElementById("method").value;
  const dx = 2 / n;

  const data = d3.range(n).map(i => {
    const left = i * dx;
    const right = (i + 1) * dx;

    let sample;
    if (method === "left") sample = left;
    else if (method === "right") sample = right;
    else sample = (left + right) / 2;

    const height = f(sample);

    return {
      i, left, right, sample, height,
      contribution: height * dx
    };
  });

  const total = d3.sum(data, d => d.contribution);

  document.getElementById("nLabel").textContent = n;
  document.getElementById("approx").textContent =
    total.toFixed(6);
  document.getElementById("error").textContent =
    Math.abs(exactArea - total).toFixed(6);
  document.getElementById("width").textContent =
    dx.toFixed(5);

  const rects = rectangles.selectAll("rect")
    .data(data, d => d.i);

  rects.exit()
    .transition().duration(200)
    .attr("height", 0)
    .remove();

  const entered = rects.enter()
    .append("rect")
    .attr("y", y(0))
    .attr("height", 0)
    .attr("fill", "#38bdf8")
    .attr("fill-opacity", 0.30)
    .attr("stroke", "#0284c7")
    .attr("stroke-width", 0.8);

  entered.merge(rects)
    .on("mouseenter", function (event, d) {
      d3.select(this)
        .attr("fill", "#fbbf24")
        .attr("fill-opacity", 0.8);

      tooltip
        .attr("x", x(d.sample))
        .attr("y", y(d.height) - 12)
        .style("opacity", 1)
        .text(`Area: ${d.contribution.toFixed(4)}`);
    })
    .on("mouseleave", function () {
      d3.select(this)
        .attr("fill", "#38bdf8")
        .attr("fill-opacity", 0.30);
      tooltip.style("opacity", 0);
    })
    .transition()
    .duration(450)
    .attr("x", d => x(d.left))
    .attr("width", d => Math.max(0, x(d.right) - x(d.left)))
    .attr("y", d => y(d.height))
    .attr("height", d => y(0) - y(d.height));
}

document.getElementById("count")
  .addEventListener("input", render);

document.getElementById("method")
  .addEventListener("change", render);

let animation = null;

document.getElementById("animate")
  .addEventListener("click", function () {
    if (animation) {
      clearInterval(animation);
      animation = null;
      this.textContent = "▶ Animate convergence";
      return;
    }

    let n = 1;
    this.textContent = "Ⅱ Pause animation";

    document.getElementById("count").value = n;
    render();

    animation = setInterval(() => {
      n = n < 10 ? n + 1 : Math.min(100, n + 5);

      document.getElementById("count").value = n;
      render();

      if (n >= 100) {
        clearInterval(animation);
        animation = null;
        document.getElementById("animate").textContent =
          "▶ Animate convergence";
      }
    }, 350);
  });

document.getElementById("reset")
  .addEventListener("click", () => {
    if (animation) clearInterval(animation);
    animation = null;
    document.getElementById("animate").textContent =
      "▶ Animate convergence";
    document.getElementById("count").value = 8;
    document.getElementById("method").value = "left";
    render();
  });

const storyEquations = [
  {
    tokens: [
      ["f(x)", false],
      ["=", false],
      ["x²", true]
    ],
    caption:
      "Start with a function. We want to measure the area underneath it."
  },
  {
    tokens: [
      ["A₁", true],
      ["=", false],
      ["f(x₁)", false],
      ["·", false],
      ["Δx", true]
    ],
    caption:
      "One rectangle contributes its height multiplied by its width."
  },
  {
    tokens: [
      ["A", false],
      ["≈", false],
      ["A₁", true],
      ["+", false],
      ["A₂", true],
      ["+", false],
      ["…", false],
      ["+", false],
      ["Aₙ", true]
    ],
    caption:
      "The total area is approximated by adding all rectangle areas."
  },
  {
    tokens: [
      ["Aₙ", false],
      ["=", false],
      ["Σ", true],
      ["f(xᵢ)", false],
      ["Δx", true]
    ],
    caption:
      "Sigma notation compactly represents the sum of all the small areas."
  },
  {
    tokens: [
      ["lim n→∞", true],
      ["Aₙ", false],
      ["=", false],
      ["∫", false],
      ["x²", false],
      ["dx", true],
      ["on [a,b]", false]
    ],
    caption:
      "As the rectangle width approaches zero, the Riemann sum becomes the definite integral."
  }
];

function updateEquation(step) {
  const equation = document.getElementById("equation");
  const caption = document.getElementById("equation-caption");

  // Fade out old mathematical tokens
  equation.querySelectorAll(".token").forEach(token => {
    token.classList.remove("visible");
  });

  // Build the new notation
  setTimeout(() => {
    equation.innerHTML = "";

    storyEquations[step].tokens.forEach(
      ([value, highlight], index) => {
        const token = document.createElement("span");
        token.className = "token" +
          (highlight ? " highlight" : "");
        token.textContent = value;

        equation.appendChild(token);
        // Stagger the appearance of each symbol
        setTimeout(() => {
          token.classList.add("visible");
        }, index * 130 + 80);
      }
    );

    caption.textContent =
      storyEquations[step].caption;

    document.getElementById("progress-fill").style.width =
      ((step + 1) / storyEquations.length * 100) + "%";

    document.getElementById("step-number").textContent =
      `STEP 0${step + 1} / 05`;

  }, 250);
}

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;

    const step = +entry.target.dataset.step;
    const n = +entry.target.dataset.n;

    document.querySelectorAll(".story-step")
      .forEach(el => el.classList.remove("active"));

    entry.target.classList.add("active");

    document.getElementById("count").value = n;
    document.getElementById("method").value =
      step >= 3 ? "mid" : "left";

    render();
    updateEquation(step);
  });
}, {
  threshold: 0.5,
  rootMargin: "-10% 0px -10% 0px"
});

document.querySelectorAll(".story-step")
  .forEach(step => observer.observe(step));

const backToTop = document.getElementById("back-to-top");

// Show button after scrolling
window.addEventListener("scroll", () => {
  if (window.scrollY > 400) {
    backToTop.classList.add("visible");
  } else {
    backToTop.classList.remove("visible");
  }
});

// Smoothly return to the beginning
backToTop.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
});

// Initial state
updateEquation(0);

render();