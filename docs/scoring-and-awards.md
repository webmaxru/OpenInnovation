# How scoring becomes an award

Review coverage and ranking answer different questions. **Coverage** asks whether every active entry has enough independent finalized reviews. **Ranking** compares the weighted assessments that count. Neither awards a prize automatically.

## From rubric to provisional ranking

Each assigned judge scores every rubric criterion from **1** (little evidence) to **5** (exceptional evidence). Each criterion contributes its weight multiplied by `(score - 1) / 4`. Weights sum to 100%, so the total ranges from 0 to 100. A judge also writes the evidence-based rationale needed to finalize. Draft scores, even complete ones, do not count.

For example, suppose an event weights usefulness at 60% and evidence at 40%. A judge gives a 5 for usefulness and a 3 for evidence. The contributions are `60 × (5 - 1) / 4 = 60` and `40 × (3 - 1) / 4 = 20`, for a total of **80/100**. If another valid finalized review totals 70, the entry's displayed weighted score is **75.00**. If the second review is *missing*, it contributes neither a score nor a review: the entry still shows **80.00** from one review, not 40.00 from two.

The event sets the **quorum**: the minimum number of valid finalized reviews *per active submission*. With a quorum of two, that last example is below quorum. A score of zero from a fully finalized all-1 review is a real score; **Not reviewed** means something different. The table rounds for display but orders by unrounded scores. Equal scores can remain tied, and a chair can recommend shared placements with a reason.

![Judge reading the official Crate Chorus evidence beside the independent weighted review form.](../src/assets/screens/judging.webp)

## The release decision, step by step

1. The [judge](judge.md) finalizes the review or declares a conflict. A conflict excludes the contribution and removes assignment access. A reopened review returns to draft; an excluded one does not count.
2. The [chair](chair.md) checks **Coverage & provisional ranking** for *every* active entry. Once all are ready, the chair selects the entries, award names and placements, explains the decision and sets the earliest publication time. The new proposal is private.
3. An independent [publisher](publisher.md) checks the latest proposal, including its rationale, then approves **that exact version**. A change to the competition evidence requires a new proposal and approval. A team member on a submitted snapshot cannot recommend, approve or publish this event's results.
4. At or after the embargo the publisher explicitly releases the approved result. Time passing alone does not publish it. The event's **Results** page displays the version, publication time, rationale, placements, project titles and receipt IDs, not individual scores, rationales or private chair notes from reviews.

If a decision needs correction after release, contact the organizer. The current platform does not offer a self-service post-publication correction workflow.
