import { ProfileForm } from '../profiles/ProfileForm';
import { profileService, ProfileError } from '../profiles/profileStore';
import { Logo } from './Logo';
import { uiSounds } from './uiSounds';

/** First run: a grown-up creates the first player. */
export function Welcome() {
  return (
    <div className="welcome">
      <div className="welcome__card">
        <Logo size={84} />
        <h1 className="welcome__title">Welcome to Kids Game Hub!</h1>
        <p className="welcome__text">
          Grown-ups: add the first player to get started. Names and progress stay on this phone, with no accounts. Only
          videos need the internet.
        </p>
        <ProfileForm
          submitLabel="Let's play!"
          onSubmit={(input) => {
            try {
              profileService.create(input);
              uiSounds.success();
              return null;
            } catch (e) {
              return e instanceof ProfileError ? e.message : 'Something went wrong. Please try again.';
            }
          }}
        />
      </div>
    </div>
  );
}
