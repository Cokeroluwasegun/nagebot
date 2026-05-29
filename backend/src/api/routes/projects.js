const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');
const projectService = require('../../services/project.service');

router.use(authMiddleware);

// Get all projects
router.get('/', async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    const projects = await db.getProjects(status, parseInt(limit));
    
    res.json({
      success: true,
      data: projects,
      count: projects.length
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Get single project
router.get('/:projectNumber', async (req, res) => {
  try {
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get milestones
    const milestones = await db.getProjectMilestones(project.id);

    res.json({
      success: true,
      data: {
        ...project,
        milestones
      }
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// Confirm project
router.post('/:projectNumber/confirm', async (req, res) => {
  try {
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await projectService.confirmProject(project.id);

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.project,
      message: 'Project confirmed and started'
    });
  } catch (error) {
    console.error('Confirm project error:', error);
    res.status(500).json({ error: 'Failed to confirm project' });
  }
});

// Cancel project
router.post('/:projectNumber/cancel', async (req, res) => {
  try {
    const { reason } = req.body;
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await projectService.cancelProject(project.id, reason);

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.project,
      message: 'Project cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel project error:', error);
    res.status(500).json({ error: 'Failed to cancel project' });
  }
});

// Mark deposit as paid
router.post('/:projectNumber/mark-deposit-paid', async (req, res) => {
  try {
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await projectService.markDepositPaid(project.id);

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.project,
      message: 'Deposit payment recorded'
    });
  } catch (error) {
    console.error('Mark deposit paid error:', error);
    res.status(500).json({ error: 'Failed to record deposit payment' });
  }
});

// Mark fully paid
router.post('/:projectNumber/mark-paid', async (req, res) => {
  try {
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await projectService.markFullyPaid(project.id);

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.project,
      message: 'Full payment recorded'
    });
  } catch (error) {
    console.error('Mark paid error:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// Complete project
router.post('/:projectNumber/complete', async (req, res) => {
  try {
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await projectService.completeProject(project.id);

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.project,
      message: 'Project marked as completed'
    });
  } catch (error) {
    console.error('Complete project error:', error);
    res.status(500).json({ error: 'Failed to complete project' });
  }
});

// Update project status
router.put('/:projectNumber/status', async (req, res) => {
  try {
    const { status } = req.body;
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const updated = await db.updateProjectStatus(project.id, status);

    res.json({
      success: true,
      data: updated,
      message: 'Project status updated'
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Add milestone
router.post('/:projectNumber/milestones', async (req, res) => {
  try {
    const { name, description } = req.body;
    const project = await db.getProjectByNumber(req.params.projectNumber);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const milestone = await db.addMilestone(project.id, name, description);

    res.status(201).json({
      success: true,
      data: milestone,
      message: 'Milestone added'
    });
  } catch (error) {
    console.error('Add milestone error:', error);
    res.status(500).json({ error: 'Failed to add milestone' });
  }
});

// Complete milestone
router.post('/:projectNumber/milestones/:milestoneId/complete', async (req, res) => {
  try {
    const milestone = await db.completeMilestone(req.params.milestoneId);

    res.json({
      success: true,
      data: milestone,
      message: 'Milestone completed'
    });
  } catch (error) {
    console.error('Complete milestone error:', error);
    res.status(500).json({ error: 'Failed to complete milestone' });
  }
});

module.exports = router;