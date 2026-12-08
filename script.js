
const button = document.getElementById("exploreBtn");

button.addEventListener("click", function() {
    document.getElementById("projects").scrollIntoView({
        behavior: "smooth"
    });
});

const extraText = document.getElementById("extraText");
const readMoreBtn = document.getElementById("readMoreBtn");

readMoreBtn.addEventListener("click", function() {

    if (extraText.style.display === "none") {
        extraText.style.display = "block";
        readMoreBtn.textContent = "Show Less";
    } else {
        extraText.style.display = "none";
        readMoreBtn.textContent = "Show More";
    }

});
const topBtn = document.getElementById("backToTop");

topBtn.addEventListener("click", function() {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});
function updateClock() {
    const now = new Date();

    document.getElementById("liveClock").textContent =
        now.toLocaleTimeString();
}

updateClock();

setInterval(updateClock, 1000);
const typingText = document.getElementById("typingText");

const message = "Hello, I'm Teja. Welcome to my Portfolio!";

let index = 0;

function typeEffect() {
    if (index < message.length) {
        typingText.textContent += message.charAt(index);
        index++;

        setTimeout(typeEffect, 100);
    }
}

typeEffect();

const contactForm = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");

contactForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const message = document.getElementById("message").value;

    formStatus.textContent = "Sending...";

    try {
        const response = await fetch(
            "https://portfolio-backend-a7w3.onrender.com/api/contact",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name,
                    email: email,
                    message: message
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong.");
        }

        formStatus.textContent = result.message || "Message sent successfully!";
        contactForm.reset();

    } catch (error) {
        formStatus.textContent = "Failed to send message. Please try again.";
        console.error(error);
    }
});
