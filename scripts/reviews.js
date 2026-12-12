const SUPABASE_URL = "https://pvjskmwkmmahzepvlavv.supabase.co";
const SUPABASE_KEY = "sb_publishable_uYjmnhDeDJWoUn34Yfppuw_fR4-0TLu";

const RATING_LABELS = {
    1: "Poor (1/5)",
    2: "Fair (2/5)",
    3: "Good (3/5)",
    4: "Very Good (4/5)",
    5: "Excellent (5/5)"
};

// Connect to Supabase safely
const supabaseClient =
    window.supabase && typeof window.supabase.createClient === "function"
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
        : null;

document.addEventListener("DOMContentLoaded", () => {
    initStarRatingPicker();
    loadApprovedReviews();
});

function initStarRatingPicker() {
    const ratingSelect = document.getElementById("review-rating");
    const starBtns = document.querySelectorAll(".star-pick-btn");
    const ratingLabel = document.getElementById("starRatingLabel");

    if (!ratingSelect || starBtns.length === 0) return;

    function syncStars(value) {
        const num = Number(value) || 0;
        starBtns.forEach((btn) => {
            const btnVal = Number(btn.getAttribute("data-value"));
            btn.classList.toggle("active", btnVal <= num);
            btn.setAttribute("aria-pressed", btnVal === num ? "true" : "false");
        });
        if (ratingLabel) {
            ratingLabel.textContent = RATING_LABELS[num] || "Select rating";
        }
    }

    starBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-value");
            ratingSelect.value = val;
            syncStars(val);
        });
    });

    ratingSelect.addEventListener("change", () => {
        syncStars(ratingSelect.value);
    });

    syncStars(ratingSelect.value || 5);
    if (!ratingSelect.value) {
        ratingSelect.value = "5";
    }
}

function setReviewStatus(el, text, stateClass) {
    if (!el) return;
    el.textContent = text;
    el.className = "review-status-msg" + (stateClass ? ` ${stateClass}` : "");
}

function createReviewCardElement(review) {
    const card = document.createElement("article");
    card.className = "review-card";

    const top = document.createElement("div");
    top.className = "review-card-top";

    const stars = document.createElement("div");
    stars.className = "review-stars";
    const rating = Math.min(5, Math.max(1, Number(review.rating) || 5));
    stars.setAttribute("aria-label", `${rating} out of 5 stars`);
    for (let i = 0; i < 5; i++) {
        const icon = document.createElement("i");
        icon.className = i < rating ? "fas fa-star" : "far fa-star";
        icon.setAttribute("aria-hidden", "true");
        stars.appendChild(icon);
    }

    const badge = document.createElement("span");
    badge.className = "review-verified-tag";
    badge.textContent = "Verified Guest";

    top.appendChild(stars);
    top.appendChild(badge);

    const textEl = document.createElement("p");
    textEl.className = "review-text";
    textEl.textContent = `"${(review.review_text || "").trim()}"`;

    const meta = document.createElement("div");
    meta.className = "reviewer-meta";

    const name = (review.reviewer_name || "Safari Guest").trim();
    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "SG";

    const avatar = document.createElement("div");
    avatar.className = "reviewer-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = initials;

    const info = document.createElement("div");
    info.className = "reviewer-info";

    const author = document.createElement("h4");
    author.textContent = name;

    const details = document.createElement("small");
    const country = (review.reviewer_country || "International Traveler").trim();
    const dateLabel = review.created_at
        ? new Date(review.created_at).toLocaleDateString("en-US", {
              month: "short",
              year: "numeric"
          })
        : "Recent Trip";
    details.textContent = `${country} • ${dateLabel}`;

    info.appendChild(author);
    info.appendChild(details);
    meta.appendChild(avatar);
    meta.appendChild(info);

    card.appendChild(top);
    card.appendChild(textEl);
    card.appendChild(meta);

    return card;
}

async function loadApprovedReviews() {
    const grid = document.getElementById("reviewsGrid");
    if (!grid || !supabaseClient) return;

    try {
        const { data, error } = await supabaseClient
            .from("reviews")
            .select("reviewer_name, reviewer_country, rating, review_text, created_at")
            .order("created_at", { ascending: false })
            .limit(3);

        if (error || !Array.isArray(data) || data.length === 0) {
            return;
        }

        const fragment = document.createDocumentFragment();
        data.forEach((item) => {
            if (item.reviewer_name && item.review_text) {
                fragment.appendChild(createReviewCardElement(item));
            }
        });

        if (fragment.childNodes.length > 0) {
            grid.prepend(fragment);
        }
    } catch (err) {
        console.warn("Could not fetch live reviews:", err);
    }
}

// Submit tourist review
async function submitReview(event) {
    event.preventDefault();

    const form = document.getElementById("review-form");
    const message = document.getElementById("review-message");
    const button = document.getElementById("submit-review");

    const reviewerName = document.getElementById("reviewer-name")?.value.trim() || "";
    const reviewerCountry = document.getElementById("reviewer-country")?.value.trim() || "";
    const ratingVal = Number(document.getElementById("review-rating")?.value);
    const reviewText = document.getElementById("review-text")?.value.trim() || "";

    if (!reviewerName || !ratingVal || reviewText.length < 10) {
        setReviewStatus(
            message,
            "Please enter your name, rating, and at least 10 characters about your safari.",
            "is-error"
        );
        return;
    }

    if (!supabaseClient) {
        setReviewStatus(
            message,
            "Review service is temporarily unavailable. Please try again shortly.",
            "is-error"
        );
        return;
    }

    button.disabled = true;
    setReviewStatus(message, "Submitting your review...", "is-loading");

    const review = {
        reviewer_name: reviewerName,
        reviewer_country: reviewerCountry,
        rating: ratingVal,
        review_text: reviewText,
        source: "website"
    };

    try {
        const { error } = await supabaseClient
            .from("reviews")
            .insert([review]);

        button.disabled = false;

        if (error) {
            setReviewStatus(
                message,
                "Unable to submit review. Please try again.",
                "is-error"
            );
            console.error(error);
            return;
        }

        if (form) form.reset();
        const ratingSelect = document.getElementById("review-rating");
        if (ratingSelect) {
            ratingSelect.value = "5";
            ratingSelect.dispatchEvent(new Event("change"));
        }

        setReviewStatus(
            message,
            "Thank you! Your review has been submitted for approval.",
            "is-success"
        );
    } catch (err) {
        button.disabled = false;
        setReviewStatus(
            message,
            "Unable to submit review. Please check your connection and try again.",
            "is-error"
        );
        console.error(err);
    }
}

window.submitReview = submitReview;
