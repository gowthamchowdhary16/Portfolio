// ===========================
// Typing Animation
// ===========================

var typed = new Typed("#typing", {
    strings: [
        "Full Stack Developer",
        "Tech Innovator",
        "AIML Engineer",
        "Open Source Learner"
    ],
    typeSpeed: 80,
    backSpeed: 50,
    backDelay: 1500,
    loop: true
});

// ===========================
// Sticky Navbar
// ===========================

const header = document.querySelector("header");

window.addEventListener("scroll", () => {
    if (window.scrollY > 50) {
        header.style.background = "rgba(15,23,42,0.85)";
        header.style.backdropFilter = "blur(15px)";
    } else {
        header.style.background = "transparent";
    }
});

// ===========================
// Mobile Menu
// ===========================

const menuBtn = document.querySelector(".menu-btn");
const navLinks = document.querySelector(".nav-links");

menuBtn.addEventListener("click", () => {
    navLinks.classList.toggle("show");
});

// ===========================
// Smooth Scroll
// ===========================

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
        e.preventDefault();

        const target = document.querySelector(this.getAttribute("href"));

        if (target) {
            target.scrollIntoView({
                behavior: "smooth"
            });
        }
    });
});

// ===========================
// Reveal on Scroll
// ===========================

const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("show-section");
        }
    });
});

document.querySelectorAll("section").forEach(section => {
    section.classList.add("hidden-section");
    observer.observe(section);
});
window.addEventListener("load", () => {

    const loader = document.getElementById("loader");

    setTimeout(() => {
        loader.style.opacity = "0";
        loader.style.visibility = "hidden";

        setTimeout(() => {
            loader.style.display = "none";
        }, 1000);

    }, 5000);

});

// Navbar Animation

window.addEventListener("scroll",()=>{

const header=document.getElementById("header");

if(window.scrollY>80){

header.style.top="10px";

header.style.width="88%";

header.style.transform="translateX(-50%) scale(.95)";

}else{

header.style.top="20px";

header.style.width="92%";

header.style.transform="translateX(-50%) scale(1)";

}

});


/*==================== THEME ====================*/

const themeBtn = document.getElementById("theme-toggle");

const icon = themeBtn.querySelector("i");

// Load saved theme
if(localStorage.getItem("theme") === "light"){

    document.body.classList.add("light");

    icon.classList.replace("fa-moon","fa-sun");

}

themeBtn.addEventListener("click",()=>{

    document.body.classList.toggle("light");

    if(document.body.classList.contains("light")){

        icon.classList.replace("fa-moon","fa-sun");

        localStorage.setItem("theme","light");

    }else{

        icon.classList.replace("fa-sun","fa-moon");

        localStorage.setItem("theme","dark");

    }

});


/*==================== GSAP ANIMATIONS ====================*/

gsap.registerPlugin(ScrollTrigger);

// Fade Up Animation
gsap.utils.toArray(".section").forEach((section) => {

    gsap.from(section, {

        opacity: 0,

        y: 80,

        duration: 1,

        ease: "power3.out",

        scrollTrigger: {

            trigger: section,

            start: "top 80%",

            toggleActions: "play none none none"

        }

    });

});

gsap.from(".project-card", {

    opacity: 0,

    y: 80,

    duration: 1,

    stagger: 0.2,

    ease: "power3.out",

    scrollTrigger: {

        trigger: ".projects",

        start: "top 70%"

    }

});

gsap.from(".hero-content > *", {

    opacity: 0,

    y: 50,

    duration: 1,

    stagger: 0.15,

    ease: "power3.out"

});

gsap.to(".profile-card", {

    y: -15,

    duration: 2,

    repeat: -1,

    yoyo: true,

    ease: "power1.inOut"

});

//==================== EMAILJS ====================//

emailjs.init({
    publicKey: "YOUR_PUBLIC_KEY"
});

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

form.addEventListener("submit", function (e) {

    e.preventDefault();

    emailjs.sendForm(
        "YOUR_SERVICE_ID",
        "YOUR_TEMPLATE_ID",
        this
    ).then(() => {

        status.innerHTML = "✅ Message sent successfully!";

        form.reset();

    }).catch(() => {

        status.innerHTML = "❌ Failed to send message.";

    });

});
/* =========================================
   PORTFOLIO LOADER
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const loader = document.getElementById("loader");
    const percent = document.getElementById("loaderPercent");

    if (!loader) return;

    const duration = 2000; // 2 seconds
    const startTime = performance.now();

    function updateLoader(currentTime) {

        const elapsed = currentTime - startTime;

        const progress = Math.min(elapsed / duration, 1);

        const percentage = Math.floor(progress * 100);

        if (percent) {
            percent.textContent = percentage;
        }

        if (progress < 1) {

            requestAnimationFrame(updateLoader);

        } else {

            // 100%
            if (percent) {
                percent.textContent = "100";
            }

            // Hide immediately
            loader.classList.add("loader-hidden");

            // Completely remove after fade
            setTimeout(() => {
                loader.style.display = "none";
            }, 300);
        }
    }

    requestAnimationFrame(updateLoader);

});
// =====================================================
// PUBLIC PROJECTS
// =====================================================

async function loadPublicProjects() {

    const container =
        document.getElementById("publicProjects");

    if (!container) return;


    try {

        const response =
            await fetch(
                "http://localhost:5000/api/projects"
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Failed to load projects"
            );

        }


        const projects =
            data.projects || [];


        if (!projects.length) {

            container.innerHTML = `

                <div class="project-empty">

                    <i class="fas fa-folder-open"></i>

                    <h3>No Projects Yet</h3>

                    <p>
                        Projects will appear here soon.
                    </p>

                </div>

            `;

            return;

        }


        container.innerHTML =
            projects
                .map(project => {

                    const image =
                        project.image_url
                            ? `http://localhost:5000${project.image_url}`
                            : "gowtham1.jpeg";


                    const technologies =
                        (project.technologies || "")
                            .split(",")
                            .map(
                                tech => tech.trim()
                            )
                            .filter(Boolean);


                    return `

                        <article
                            class="project-card"
                        >

                            <!-- PROJECT IMAGE -->

                            <div class="project-image">

                                <img
                                    src="${image}"
                                    alt="${escapeProjectHtml(project.title)}"
                                >

                            </div>


                            <!-- PROJECT CONTENT -->

                            <div class="project-content">

                                ${
                                    project.category
                                    ? `
                                        <span class="project-category">
                                            ${escapeProjectHtml(
                                                project.category
                                            )}
                                        </span>
                                    `
                                    : ""
                                }


                                <h3>
                                    ${escapeProjectHtml(
                                        project.title
                                    )}
                                </h3>


                                <p>
                                    ${escapeProjectHtml(
                                        project.description || ""
                                    )}
                                </p>


                                <!-- TECHNOLOGIES -->

                                ${
                                    technologies.length
                                    ? `
                                        <div class="tech-stack">

                                            ${technologies
                                                .map(
                                                    tech => `
                                                        <span>
                                                            ${escapeProjectHtml(
                                                                tech
                                                            )}
                                                        </span>
                                                    `
                                                )
                                                .join("")
                                            }

                                        </div>
                                    `
                                    : ""
                                }


                                <!-- BUTTONS -->

                                <div class="project-buttons">

                                    ${
                                        project.live_url
                                        ? `
                                            <a
                                                href="${escapeProjectAttribute(
                                                    project.live_url
                                                )}"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                class="demo-btn"
                                            >
                                                <i class="fas fa-external-link-alt"></i>
                                                Live Demo
                                            </a>
                                        `
                                        : ""
                                    }


                                    ${
                                        project.github_url
                                        ? `
                                            <a
                                                href="${escapeProjectAttribute(
                                                    project.github_url
                                                )}"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                class="github-btn"
                                            >
                                                <i class="fab fa-github"></i>
                                                GitHub
                                            </a>
                                        `
                                        : ""
                                    }

                                </div>

                            </div>

                        </article>

                    `;

                })
                .join("");


    } catch (error) {

        console.error(
            "Projects error:",
            error
        );


        container.innerHTML = `

            <div class="project-empty">

                <i class="fas fa-triangle-exclamation"></i>

                <h3>
                    Unable to load projects
                </h3>

                <p>
                    Please try again later.
                </p>

            </div>

        `;

    }

}


// =====================================================
// SECURITY HELPERS
// =====================================================

function escapeProjectHtml(value) {

    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


function escapeProjectAttribute(value) {

    return String(value || "")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// =====================================================
// LOAD PROJECTS
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        loadPublicProjects();

    }
);