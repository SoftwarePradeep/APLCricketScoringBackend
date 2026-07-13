const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Team = require('../models/Team');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'apl-secret-key';

async function findUserByIdentifier({ id, token, username }) {
  let user = null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload && payload.id) {
        user = await User.findById(payload.id);
      }
    } catch (err) {
      // invalid token, fall back to id/username
    }
  }
  if (!user && id) {
    try {
      user = await User.findById(id);
    } catch (err) {
      // invalid id format, ignore
    }
  }
  if (!user && username) {
    user = await User.findOne({ username: username.toLowerCase() });
  }
  return user;
}

async function resolveSelectedPlayers(selectedPlayers) {
  if (!Array.isArray(selectedPlayers)) return null;

  const players = [];
  for (const playerEntry of selectedPlayers) {
    let identifier = {};
    if (typeof playerEntry === 'string') {
      identifier.id = playerEntry;
    } else if (playerEntry && typeof playerEntry === 'object') {
      identifier.id = playerEntry.id || playerEntry._id;
      identifier.username = playerEntry.username;
    }

    let foundUser = null;
    if (identifier.id) {
      try {
        foundUser = await User.findById(identifier.id);
      } catch (err) {
        // ignore invalid id format
      }
    }
    if (!foundUser && identifier.username) {
      foundUser = await User.findOne({ username: identifier.username.toLowerCase() });
    }
    if (!foundUser) {
      return { error: `Selected player not found: ${identifier.id || identifier.username}` };
    }
    players.push({ user: foundUser._id, username: foundUser.username });
  }
  return { players };
}

// POST /addTeam
router.post('/addTeam', async (req, res) => {
  try {
    const { teamName, city, logo, selectedPlayers } = req.body;

    if (!teamName || !city || !Array.isArray(selectedPlayers) || selectedPlayers.length === 0) {
      return res.status(400).json({ message: 'teamName, city, and selectedPlayers are required.' });
    }

    const existingTeam = await Team.findOne({ teamName: teamName.trim() });
    if (existingTeam) {
      return res.status(400).json({ message: 'Team name already exists.' });
    }

    const resolved = await resolveSelectedPlayers(selectedPlayers);
    if (resolved.error) {
      return res.status(400).json({ message: resolved.error });
    }

    const team = new Team({
      teamName: teamName.trim(),
      city: city.trim(),
      logo: logo || null,
      selectedPlayers: resolved.players,
    });

    await team.save();
    res.status(201).json({ message: 'Team created successfully', team });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /editTeam
router.put('/editTeam', async (req, res) => {
  try {
    const { teamId, currentTeamName, teamName, city, logo, selectedPlayers } = req.body;

    if (!teamId && !currentTeamName) {
      return res.status(400).json({ message: 'teamId or currentTeamName is required to identify the team.' });
    }

    let team = null;
    if (teamId) {
      try {
        team = await Team.findById(teamId);
      } catch (err) {
        // ignore invalid id format
      }
    }
    if (!team && currentTeamName) {
      team = await Team.findOne({ teamName: currentTeamName.trim() });
    }

    if (!team) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    if (teamName && teamName.trim() !== team.teamName) {
      const duplicate = await Team.findOne({ teamName: teamName.trim(), _id: { $ne: team._id } });
      if (duplicate) {
        return res.status(400).json({ message: 'Team name already exists.' });
      }
      team.teamName = teamName.trim();
    }

    if (city) team.city = city.trim();
    if (logo !== undefined) team.logo = logo || null;

    if (selectedPlayers) {
      if (!Array.isArray(selectedPlayers) || selectedPlayers.length === 0) {
        return res.status(400).json({ message: 'selectedPlayers must be a non-empty array.' });
      }
      const resolved = await resolveSelectedPlayers(selectedPlayers);
      if (resolved.error) {
        return res.status(400).json({ message: resolved.error });
      }
      team.selectedPlayers = resolved.players;
    }

    await team.save();
    res.json({ message: 'Team updated successfully', team });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /getMyTeams
router.get('/getMyTeams', async (req, res) => {
  try {
    const { id, token, username } = req.query;

    if (!id && !token && !username) {
      return res.status(400).json({ message: 'id, token or username is required to identify the current user.' });
    }

    const user = await findUserByIdentifier({ id, token, username });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const teams = await Team.find({ 'selectedPlayers.user': user._id });
    res.json({ message: 'Teams retrieved successfully', teams });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
