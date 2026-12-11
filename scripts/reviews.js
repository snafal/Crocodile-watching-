
const SUPABASE_URL = "https://pvjskmwkmmahzepvlavv.supabase.co";
const SUPABASE_KEY = "sb_publishable_uYjmnhDeDJWoUn34Yfppuw_fR4-0TLu";

// Connect to Supabase
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Submit tourist review
async function submitReview(event) {
    event.preventDefault();

    const message = document.getElementById("review-message");
    const button = document.getElementById("submit-review");

    button.disabled = true;
    message.textContent = "Submitting your review...";

    const review = {
        reviewer_name: document.getElementById("reviewer-name").value.trim(),
        reviewer_country: document.getElementById("reviewer-country").value.trim(),
        rating: Number(document.getElementById("review-rating").value),
        review_text: document.getElementById("review-text").value.trim(),
        source: "website"
    };

    const { error } = await supabaseClient
        .from("reviews")
        .insert([review]);

    button.disabled = false;

    if (error) {
        message.textContent = "Unable to submit review. Please try again.";
        console.error(error);
        return;
    }

    document.getElementById("review-form").reset();
    message.textContent =
        "Thank you! Your review has been submitted for approval.";
}
