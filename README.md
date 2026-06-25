# TODOulette

![React](https://img.shields.io/badge/React-Frontend-61DAFB)

![PHP](https://img.shields.io/badge/PHP-Backend-777BB4)

![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1)

![WebSockets](https://img.shields.io/badge/WebSockets-Real--Time-orange)

![Agile](https://img.shields.io/badge/Agile-Team%20Project-success)

![License](https://img.shields.io/badge/License-MIT-blue)

A full-stack productivity and social web application developed by a five-person Agile software engineering team. TODOulette combines task management, social networking, multiplayer games, a virtual economy, and real-time collaboration into a platform designed to encourage productivity through gambling/games.


# Overview

TODOulette was developed over 5 Agile development sprints as a collaborative software engineering project.

The application changes task management by integrating social networking, multiplayer games, a virtual reward economy, tutor communication, and community interaction into a single platform. Rather than functioning as a simple to-do list, the platform motivates users through accountability, progression systems, and interactive experiences.

The project consists of a React frontend, a PHP backend exposing REST-style APIs, a relational database, and WebSocket services used for real-time multiplayer game sessions and communication.

# Features

## User Accounts

- Secure user registration and authentication
- Session management
- Password reset workflow
- User profile customization
- Profile picture uploads
- Account management

## Task Management

- Create, edit, and delete tasks
- Complete and track tasks
- Weekly recurring tasks
- Productivity tracking
- User notes and reminders

## Social Features

- Friend search
- Friend requests
- Friend management
- Public user profiles
- User ratings
- Community interaction

## Virtual Economy

- Virtual currency
- Reward system
- Badge progression
- In-application shop
- Unlockable items
- Achievement tracking

## Real-Time Multiplayer

- Live multiplayer game sessions
- Real-time game state synchronization
- Session-based communication
- In-game chat
- Multiplayer gambling mechanics integrated into game sessions

## Tutor System

- Tutor registration
- Tutor search
- Tutor messaging
- Inbox management
- Status tracking

## Additional Features

- Image uploads
- User-generated content
- Notifications
- Session synchronization
- Modular game architecture
- Responsive user interface

# Technology Stack

## Frontend

- React
- Vite
- JavaScript
- HTML
- CSS

## Backend

- PHP
- MySQL
- REST-style API architecture

## Real-Time Communication

- WebSockets

## Development

- Git
- GitHub
- Agile
- Scrum

# Architecture

The application follows a client-server architecture with dedicated real-time communication services.


                    React Frontend
                           │
          ┌────────────────┼────────────────┐
          │                │                │
          ▼                ▼                ▼
      REST API        WebSocket Server   Authentication
          │                │
          └────────────┬───┘
                       ▼
                  PHP Backend
                       │
                       ▼
                    MySQL Database

      • Users
      • Tasks
      • Friends
      • Profiles
      • Games
      • Shop
      • Tutor System
      • Rewards
      • Sessions

The frontend communicates with numerous backend endpoints responsible for authentication, profile management, task tracking, social networking, multiplayer game logic, rewards, tutor communication, and user progression. Real-time multiplayer gameplay and session communication are handled separately through WebSocket connections.

# My Contributions

This project was developed collaboratively by a 5 person Agile software engineering team.

My primary contributions included:

- Designed and implemented multiple game features
- Developed the Shop page and supporting functionality
- Designed and implemented the Friends page
- Designed the Profile page
- Assisted with frontend and backend debugging throughout development
- Contributed to feature integration across multiple Agile development sprints
- Collaborated using Git version control, sprint planning, and Scrum development practices

As with most Agile software projects, responsibilities evolved throughout development, and I contributed across multiple areas of the application while working closely with teammates to deliver new features and refine existing functionality.

# Software Engineering Practices

The project was developed using modern collaborative software engineering practices, including:

- Agile development methodology
- Scrum sprint planning and retrospectives
- Git-based version control
- Team feature integration
- Incremental development
- Collaborative debugging
- Iterative UI refinement
- Continuous feature testing

# Lessons Learned

Developing TODOulette provided hands-on experience building and maintaining a large collaborative full-stack application.

Key lessons included:

- Coordinating development across multiple contributors
- Managing merge conflicts and shared codebases
- Designing modular frontend components
- Building RESTful backend services
- Integrating frontend, backend, database, and WebSocket services
- Debugging complex application state
- Delivering software through iterative Agile development

# Future Improvements

Potential future enhancements include:

- Expand real-time WebSocket communication to tutor messaging
- Improve multiplayer synchronization scalability
- Responsive mobile redesign
- Automated frontend and backend testing
- Containerized deployment using Docker
- Cloud deployment with CI/CD pipelines
- Improved accessibility support
- Enhanced analytics and reporting

# Project Status

Completed as a collaborative software engineering project demonstrating full-stack web development, real-time communication, Agile software engineering, and modern team-based application development.
