# T22: Review/Rating UI Components


Penanggung Jawab:  
Frontend Developer

**Mengapa task ini penting:** UI review/rating harus mudah dan cepat — kalau ribet, user tidak akan memberikan review, dan sistem reputasi tidak bekerja.

Diagram:  
![Diagram untuk T22][image26]  
Apa yang harus dilakukan:

* Create star rating input component at packages/ui/src/components/star-rating.tsx:  
* Reusable component accepting value (0-5), onChange, size, readonly props  
* Interactive mode: hover to preview rating, click to set  
* Read-only mode: display filled/empty stars with half-star support  
* Uses Lucide Star icon, filled with \#F97316 (accent orange)  
* Accessible: keyboard navigation (arrow keys to change rating), aria-labels  
* Export from packages/ui/src/index.ts  
* Create review form component at apps/web/app/pekerjaan/\[id\]/_components/ReviewForm.tsx:  
* Only shown when job status \= 'completed' and current user is the CLIENT who owns the job  
* Fields:  
* Star rating (1-5, required) using StarRating component  
* Text review (textarea, 10-500 chars, optional) — placeholder: "Ceritakan pengalaman Anda..."  
* Category badges auto-filled (read-only) showing the job's category  
* Submit button: "Kirim Ulasan"  
* POST to /api/reviews with { job_id, rating, comment }  
* On success: job transitions to reviewed status, toast "Ulasan berhasil dikirim", form disappears  
* Validation: rating required (show "Pilih rating" error), comment min 10 chars if provided  
* Create review list component at apps/web/app/profil/\[id\]/_components/ReviewList.tsx:  
* Displays all reviews for a user (worker profile page)  
* Fetch from /api/users/{id}/reviews — paginated (10 per page)  
* Each review card: reviewer name, star rating, comment text, date (relative "2 hari lalu")  
* Average rating summary at top: large star display + "4.5 dari 5 (23 ulasan)"  
* Empty state: "Belum ada ulasan" with subtle icon  
* Create review summary badge at packages/ui/src/components/review-badge.tsx:  
* Compact badge: ⭐ 4.5 (23) — for use in job cards, applicant cards, etc.  
* Accepts rating and count props  
* Shows "Baru" (new) label if count \< 3  
* Integrate review components:  
* Add ReviewForm to job detail page (T20) — show after job completed  
* Add ReviewList to worker profile page (T18)  
* Add ReviewBadge to applicant cards (T20) and job cards (T17)

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* NO photo/image uploads with reviews  
* NO reply-to-review functionality  
* NO review editing or deletion after submission  
* NO review moderation UI (admin reviews in T24)  
* NO sorting/filtering reviews beyond pagination

Dependensi:  
Depends On: T11, T13  
Blocks: T25  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
  Scenario: Client submits a review for completed job  
    Tool: Playwright  
    Preconditions: Client logged in, job at 'completed' status, client is job owner  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Assert \[data-testid="review-form"\] is visible  
      3\. Click 4th star in \[data-testid="star-rating-input"\]  
      4\. Type "Pekerja sangat profesional dan tepat waktu" in \[data-testid="review-comment"\]  
      5\. Click \[data-testid="btn-kirim-ulasan"\]  
      6\. Wait for success (timeout: 5s)  
      7\. Assert toast shows "Ulasan berhasil dikirim"  
      8\. Assert \[data-testid="review-form"\] is no longer visible  
      9\. Assert \[data-testid="status-badge"\] shows "Diulas"  
      10\. Screenshot: .sisyphus/evidence/task-22-submit-review.png  
    Expected Result: Review submitted, job transitions to 'reviewed', form disappears  
    Failure Indicators: Form still visible, status not updated, error toast  
    Evidence: .sisyphus/evidence/task-22-submit-review.png

  Scenario: Review form validation — missing rating  
    Tool: Playwright  
    Preconditions: Client logged in, job at 'completed' status  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Do NOT click any star  
      3\. Click \[data-testid="btn-kirim-ulasan"\]  
      4\. Assert error message "Pilih rating" is visible  
      5\. Assert form is NOT submitted (still visible)  
      6\. Screenshot: .sisyphus/evidence/task-22-validation-error.png  
    Expected Result: Validation prevents submission, error message shown  
    Failure Indicators: Form submits without rating, no error message  
    Evidence: .sisyphus/evidence/task-22-validation-error.png

  Scenario: Worker profile displays reviews  
    Tool: Playwright  
    Preconditions: Worker profile with 5 reviews, avg rating 4.2  
    Steps:  
      1\. Navigate to /profil/{worker-id}  
      2\. Assert \[data-testid="review-summary"\] shows "4.2 dari 5 (5 ulasan)"  
      3\. Assert \[data-testid="review-card"\] count \= 5  
      4\. Assert first review card contains: reviewer name, star rating, comment text, relative date  
      5\. Screenshot: .sisyphus/evidence/task-22-review-list.png  
    Expected Result: All 5 reviews visible with correct data, summary rating accurate  
    Failure Indicators: Wrong count, missing data fields, wrong average  
    Evidence: .sisyphus/evidence/task-22-review-list.png

  Scenario: Star rating keyboard accessibility  
    Tool: Playwright  
    Preconditions: Client on completed job page, review form visible  
    Steps:  
      1\. Navigate to /pekerjaan/{job-id}  
      2\. Tab to \[data-testid="star-rating-input"\]  
      3\. Press ArrowRight 3 times  
      4\. Assert 3 stars are filled (aria-valuenow="3")  
      5\. Press ArrowRight 1 more time  
      6\. Assert 4 stars filled (aria-valuenow="4")  
      7\. Press ArrowLeft 1 time  
      8\. Assert 3 stars filled (aria-valuenow="3")  
      9\. Screenshot: .sisyphus/evidence/task-22-keyboard-a11y.png  
    Expected Result: Star rating fully navigable via keyboard  
    Failure Indicators: Keyboard has no effect, wrong aria values, visual mismatch  
    Evidence: .sisyphus/evidence/task-22-keyboard-a11y.png  
Pesan Commit:  
feat(ui): add star rating, review form, review list, and review badge components
