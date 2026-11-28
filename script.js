// =========================
// SCROLL REVEAL ANIMATION
// =========================

const revealElements = document.querySelectorAll(
    ".intro-section, .latest-section, .image-story, .about-section, .life-lately, .contact-section"
);

revealElements.forEach(element => {
    element.classList.add("reveal");
});

const observer = new IntersectionObserver(
    entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    },
    {
        threshold: 0.15
    }
);

revealElements.forEach(element => {
    observer.observe(element);
});


// =========================
// NEWSLETTER FORM
// =========================

const newsletterForm = document.getElementById("newsletter-form");
const newsletterMessage = document.getElementById("newsletter-message");

newsletterForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = document.getElementById("newsletter-email").value;

    if (email.trim() === "") {
        newsletterMessage.textContent = "Please enter your email.";
        return;
    }

    newsletterMessage.textContent =
        "Thank you for joining! You're officially in the loop 🌿";

    newsletterMessage.style.color = "#f7fbdc";

    newsletterForm.reset();

});


// =========================
// CONTACT FORM
// =========================

const contactForm = document.getElementById("contact-form");
const contactMessage = document.getElementById("contact-message");

contactForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const message = document.getElementById("message").value;

    if (
        name.trim() === "" ||
        email.trim() === "" ||
        message.trim() === ""
    ) {
        contactMessage.textContent = "Please complete all fields.";
        return;
    }

    contactMessage.textContent =
        "Thank you for your message! I'll get back to you soon 🌿";

    contactForm.reset();

});


// =========================
// BUTTON INTERACTION
// =========================

document.querySelectorAll(".pill-button").forEach(button => {

    button.addEventListener("click", function () {

        this.style.transform = "scale(0.96)";

        setTimeout(() => {
            this.style.transform = "";
        }, 150);

    });

});


// =========================
// IMAGE LOADING
// =========================

document.querySelectorAll("img").forEach(image => {

    image.addEventListener("error", function () {
        this.style.backgroundColor = "#39402b";
    });

});