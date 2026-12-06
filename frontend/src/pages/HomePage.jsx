import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import FeatureCard from "../components/ui/FeatureCard";

import { fetchHealth } from "../services/api";


import {
  ArrowRight,
  Sparkles,
  HeartPulse,
  ShieldCheck,
  Video,
  CalendarCheck,
  Apple,
  BarChart3,
  Activity,
  Target,
  OrbitLogo,
  Gmail,
  LinkedIn,
} from "../components/ui/Icons";

const features = [

  {
    title: "Live Workout",
    description: "Follow real-time workout sessions",
    image: "/images/live-workout.webp",
    icon: Video,
    theme: "rose",
    to: "/workout",
  },

  {
    title: "AI Workout Generator",
    description: "Get personalized workout plans",
    image: "/images/workout-generator.webp",
    icon: CalendarCheck,
    theme: "mint",
    to: "/features/workout-generator",
  },

  {
    title: "AI Nutrition Scanner",
    description: "Scan food & view nutrition details",
    image: "/images/nutrition-scanner.webp",
    icon: Apple,
    theme: "peach",
    to: "/features/nutrition-scanner",
  },

  {
    title: "Workout Analytics",
    description: "See your progress with insights",
    image: "/images/workout-analytics.webp",
    icon: BarChart3,
    theme: "violet",
    to: "/features/workout-analytics",
  },

];


const benefits = [

  {
    icon: Activity,
    title: "Smart Training",
    description: "Real-time exercise feedback.",
  },

  {
    icon: Target,
    title: "Personalized Plans",
    description: "Workouts tailored to your goals.",
  },

  {
    icon: ShieldCheck,
    title: "Privacy First",
    description: "Your workout videos stay on your device.",
  },

  {
    icon: BarChart3,
    title: "Track Progress",
    description: "Monitor your performance over time.",
  },

];


const contactEmail = "kunalsahu80074@gmail.com";
const linkedinUrl = "https://www.linkedin.com/in/kunal-sahu-840b8837a/";





export default function HomePage() {

  const [apiStatus, setApiStatus] = useState(
    "Checking backend..."
  );

  const [apiIsOnline, setApiIsOnline] = useState(false);


  useEffect(() => {

    let active = true;

    async function checkBackend() {

      try {

        await fetchHealth();

        if (active) {

          setApiStatus("Backend connected");
          setApiIsOnline(true);
        }

      } catch {

        if (active) {

          setApiStatus("Backend offline");
          setApiIsOnline(false);
        }
      }
    }

    checkBackend();

    return () => {

      active = false;
    };

  }, []);


  return (

    <>

      <section
        className="hero container"
        aria-labelledby="hero-heading"
      >

        <div className="hero__content">

          <p className="hero__eyebrow">

            <Sparkles
              size={20}
              aria-hidden="true"
            />

            Your AI Fitness Companion

          </p>


          <h1 id="hero-heading">

            Train Smarter,

            <br />

            <span>Live Healthier</span>

          </h1>


          <p className="hero__description">

            Get personalized workout plans, track your progress,
            scan nutrition, and achieve your fitness goals with AI.

          </p>


          <div className="hero__actions">

            <Link
              to="/signup"
              className="button button--green button--large"
            >

              Start Your Journey

              <ArrowRight
                className="fo-icon--arrow"
                aria-hidden="true"
              />

            </Link>


            <Link
              to="/workout"
              className="hero__text-link"
            >

              Explore Live Workout

            </Link>

          </div>

        </div>


        <div className="hero__visual">

          <img
            src="/images/hero-light.webp"
            alt="Athlete holding a fitness shaker"
            className="fo-hero-image fo-hero-image--light"
          />


          <img
            src="/images/hero-athlete.webp"
            alt="Athlete holding a fitness shaker"
            className="fo-hero-image fo-hero-image--dark"
          />


          <div
            className="hero__motto"
            aria-hidden="true"
          >

            Be Fit

            <br />

            Be Strong <span>♥</span>

          </div>


          <div className="hero__pill">

            <HeartPulse
              size={19}
              aria-hidden="true"
            />

            Your goals, your pace

          </div>

        </div>

      </section>


      <section
        className="features-section container"
        id="features"
        aria-labelledby="features-heading"
      >

        <div className="section-intro">

          <div>

            <p className="section-kicker">

              ONE PLATFORM. EVERY FITNESS GOAL.

            </p>

            <h2 id="features-heading">

              Explore FitOrbit

            </h2>

          </div>


          <p>

            Everything you need to train, eat and feel
            better—all in one place.

          </p>

        </div>


        <div className="feature-grid">

          {features.map((feature) => (

            <FeatureCard
              key={feature.title}
              {...feature}
            />

          ))}

        </div>

      </section>


      <section
        className="fo-about container"
        id="about"
        aria-labelledby="about-heading"
      >

        <p className="section-kicker">

          ABOUT US

        </p>

        <h2 id="about-heading">

          Fitness made smarter.

        </h2>

        <p className="fo-section-description">

          FitOrbit combines AI-powered workouts, nutrition
          analysis and progress tracking in one platform to support your fitness journey.

        </p>

      </section>


      <section
        className="fo-why container"
        id="why-us"
        aria-labelledby="why-heading"
      >

        <div className="fo-section-heading">

          <p className="section-kicker">

            WHY FITORBIT

          </p>

          <h2 id="why-heading">

            Built for your goals.

          </h2>

        </div>


        <div className="fo-benefits-grid">

          {benefits.map((benefit) => {

            const Icon = benefit.icon;

            return (

              <article
                className="fo-benefit-card"
                key={benefit.title}
              >

                <div className="fo-benefit-icon">

                  <Icon
                    size={26}
                    aria-hidden="true"
                  />

                </div>

                <h3>

                  {benefit.title}

                </h3>

                <p>

                  {benefit.description}

                </p>

              </article>

            );

          })}

        </div>

      </section>


      <section
        className="fo-cta container"
        aria-labelledby="cta-heading"
      >

        <h2 id="cta-heading">

          Ready to get started?

        </h2>

        <p className="fo-section-description">

          Take the next step toward your fitness goals.

        </p>

        <Link
          to="/workout"
          className="button button--green"
        >

          Get Started

          <ArrowRight
            className="fo-icon--arrow"
            aria-hidden="true"
          />

        </Link>

      </section>


      <section
        className="fo-contact container"
        id="contact"
        aria-labelledby="contact-heading"
      >

        <p className="section-kicker">
          CONTACT
        </p>

        <h2 id="contact-heading">
          Get in touch.
        </h2>

        <p className="fo-section-description">
          Questions, feedback or suggestions? Connect with us.
        </p>

        <div className="fo-contact-links">

          <a
            href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contactEmail)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="fo-contact-link"
          >
            <Gmail size={24} />

            Gmail
          </a>

          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fo-contact-link"
          >
            <LinkedIn size={24} />

            LinkedIn
          </a>

        </div>

      </section>




      <footer className="fo-footer container">

        <div className="fo-footer-brand">

          <OrbitLogo size={27} aria-hidden="true" />

          <strong>

            Fit<span>Orbit</span>

          </strong>

        </div>

        <p>

          © 2026 FitOrbit

        </p>

      </footer>

    </>

  );

}