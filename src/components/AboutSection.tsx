export function AboutSection() {
  return (
    <section id="about" className="about-section" aria-labelledby="about-heading">
      <div className="about-container">
        <div className="about-media">
          <h2 id="about-heading" className="about-script-heading">
            A little about me...
          </h2>

          <div className="about-photo-frame">
            <img
              src="/assets/1.jpeg"
              alt="Pragya Shree"
              className="about-photo"
            />
          </div>
        </div>

        <div className="about-divider" aria-hidden="true" />

        <div className="about-content">
          <div className="about-body">
            <p>
              Hey! I&apos;m <span className="about-inline-signature">Pragya Shree</span>, an
              AI &amp; Data Engineering undergraduate at IIIT Kota (2025–2029).
            </p>
            <p>
              I&apos;m someone who&apos;s naturally curious, loves exploring new things and
              rarely sticks to just one interest. I enjoy creating, experimenting with ideas
              and finding little ways to bring imagination to life.
            </p>
            <p>
              While technology gives me a space to build and solve problems, creativity gives
              me a different way to express myself. I love being involved in communities,
              taking up new responsibilities, meeting people and learning from different
              experiences.
            </p>
            <p>
              I believe there&apos;s always something new to discover, something to create
              and room to become a little better than yesterday.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
