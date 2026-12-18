# Copupbid Client Interaction Checklist

## First 13 Updates

- [x] Button press - subtle enabled-button press response in [global.css](src/styles/global.css).
- [x] Tab indicator - animated Send/History tabs on `/trade` in [Trade.jsx](src/pages/Trade/Trade.jsx).
- [x] Number counter - animated wallet balance on `/dashboard` and mission count on `/heist` using [AnimatedNumber.jsx](src/components/ui/AnimatedNumber.jsx).
- [x] Expanding cards - existing hover/focus lift and image expansion on dashboard cards and `/heist` cards.
- [x] Magnetic buttons - desktop pointer response on `/heist` action buttons in [HeistCard.jsx](src/pages/Heist/HeistCard.jsx).
- [x] Mouse spotlight - desktop pointer highlight on `/heist` cards in [HeistCard.module.css](src/pages/Heist/HeistCard.module.css).
- [x] Icon morphing - wallet visibility on `/dashboard` and tab icons on `/trade`.
- [x] Expanding buttons - Trade refresh action expands on hover/focus in [Trade.module.css](src/pages/Trade/Trade.module.css).
- [x] Slide direction - Send/History content slides with tab direction on `/trade`.
- [x] Animated sorting - choose recent or name order on `/cart`.
- [x] Drag and drop - reorder question rows in the question editor at `/admin/heists`; the numeric order updates with the row.
- [x] Interruptible animations - Framer Motion spring/layout animations; reduced-motion preference is respected.
- [x] Animated undo - remove a product from `/cart`, then use Undo in the toast.

## Additional 11 Updates

- [x] Theme switching - toggle standard/high-contrast mode in the user profile drawer or admin navigation; stored in local storage by [ThemeToggle.jsx](src/components/ui/ThemeToggle.jsx).
- [x] Progress indicators - route-change progress line on user and admin navigation in [RouteProgress.jsx](src/components/ui/RouteProgress.jsx).
- [x] Skeleton transition - staggered skeleton entrance and loading/content/empty transition on `/cart`; shared [SkeletonGrid.jsx](src/components/SkeletonGrid/SkeletonGrid.jsx) also covers Trade loading.
- [x] Input feedback - keyboard-focus lift and native invalid-field border feedback across forms in [global.css](src/styles/global.css).
- [x] Elastic overscroll - native touch scrolling and contained overscroll in the user profile drawer, alerts list, and admin mobile menu.
- [x] Swipe actions - swipe left on `/cart` items to remove and undo; swipe left on unused question-bank rows to select on mobile.
- [x] Hold to confirm - press and hold destructive admin confirmations, or use Enter, in [AdminDialog.jsx](src/components/admin/AdminDialog.jsx).
- [x] Floating toolbar - draggable admin heist quick tools animate into view on mobile at `/admin/heists`.
- [x] Particle feedback - small success burst in user and admin success toasts; disabled for reduced-motion preference.
- [x] Multi-selection stacking - select unused questions, including swipe selection on mobile, then bulk-delete with one confirmation at `/admin/heists/question-bank`.
- [x] Empty-state transition - animated empty states in the cart and admin heist workflows.

## Test Routes

- User: `/dashboard`, `/heist`, `/trade`, `/cart`, and any form page.
- Admin: `/admin/heists`, `/admin/heists/question-bank`, and any destructive action dialog.
- Mobile checks: open the user profile drawer, admin navigation menu, Cart, and Question Bank at a narrow viewport.
- Theme checks: use the profile drawer's theme icon on user pages or the theme icon in admin navigation; reload to confirm the preference persists.

## Heist Card Flow

- [x] User cards at `/heist` keep their full image area reserved while the artwork blurs in, tilt up to 10 degrees toward a desktop pointer, and parallax the artwork and layered title/prize content.
- [x] Use **Details** on a user heist card to expand from its list position; flip to the reverse for mission terms and player counts, then flip back or close. Join/Play/View remains available from both faces.
- [x] Admin cards at `/admin/heists` use same-size loading skeletons, tilt and flip on selection, show operational stats on the reverse, and grow into the selected management panel.
- [x] Reduced-motion preferences suppress card tilt and shorten card transition movement.