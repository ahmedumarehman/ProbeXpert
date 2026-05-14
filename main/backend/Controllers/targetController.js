const Target = require('../Models/Target');
const User = require('../Models/User');
const Scan = require('../Models/Scan');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/v1/targets
 * Retrieves all targets (or targets for the current user if needed).
 */
const getTargets = async (req, res) => {
    try {
      const targets = await Target.find();
  
      // For each target, find its latest scan and attach lastScanDate and networkSecurity info
      const enhancedTargets = await Promise.all(
        targets.map(async (target) => {
          // Find the latest scan for this target, sorted by updatedAt descending
          const latestScan = await Scan.findOne({ target: target._id })
            .sort({ updatedAt: -1 })
            .populate('results')
            .populate({
              path: 'results',
              populate: [
                {
                  path: 'subdomains'
                },
                {
                  path: 'networkSecurity.IP_Variables'
                },
                {
                  path: 'networkSecurity.Vulnerability_Variables'
                },
                {
                  path: 'networkSecurity.Risk_Factors'
                },
                {
                  path: 'networkSecurity.IP_Risk_Table'
                },
                {
                  path: 'applicationSecurity'
                },
                {
                  path: 'applicationSecurity.alerts'
                },
                {
                  path: 'applicationSecurity.reports'
                },
                {
                  path: 'dnsHealth'
                },
                {
                  path: 'ipReputation'
                }
              ]
            });
            
          // Convert Mongoose document to plain JS object so we can attach new fields
          let targetObj = target.toObject();
          
          if (latestScan) {
            targetObj.lastScanDate = latestScan.updatedAt;
            targetObj.results = latestScan._id;

            // Calculate average risk factors
            let riskFactors = {
              network: 0,
              application: 0,
              dns: 0,
              ipReputation: 0,
              count: 0
            };

            // Network Security Risk
            if (latestScan.results?.networkSecurity?.["Overall Average Risk Factor (%)"]) {
              riskFactors.network = latestScan.results.networkSecurity["Overall Average Risk Factor (%)"]/10;
              riskFactors.count++;
            }

            // Application Security Risk
            if (latestScan.results?.applicationSecurity?.risk?.score) {
              riskFactors.application = latestScan.results.applicationSecurity.risk.score;
              riskFactors.count++;
            }

            // DNS Health Risk
            if (latestScan.results?.dnsHealth?.length > 0) {
              const dnsRisks = latestScan.results.dnsHealth.map(dns => dns.Risk_Factor || 0);
              riskFactors.dns = dnsRisks.reduce((a, b) => a + b, 0) / dnsRisks.length;
              riskFactors.count++;
            }

            // IP Reputation Risk
            if (latestScan.results?.ipReputation?.length > 0) {
              const ipRisks = latestScan.results.ipReputation.map(ip => ip.Risk_Factor || 0);
              riskFactors.ipReputation = ipRisks.reduce((a, b) => a + b, 0) / ipRisks.length;
              riskFactors.count++;
            }

            // Calculate overall average risk factor
            const overallRiskFactor = riskFactors.count > 0
              ? (riskFactors.network + riskFactors.application + riskFactors.dns + riskFactors.ipReputation) / riskFactors.count
              : 0;

            targetObj.riskFactors = {
              network: riskFactors.network,
              application: riskFactors.application,
              dns: riskFactors.dns,
              ipReputation: riskFactors.ipReputation,
              overall: overallRiskFactor
            };
          } else {
            targetObj.lastScanDate = null;
            targetObj.results = null;
            targetObj.riskFactors = {
              network: 0,
              application: 0,
              dns: 0,
              ipReputation: 0,
              overall: 0
            };
          }
          return targetObj;
        })
      );
  
      res.status(200).json({
        status: 'success',
        data: enhancedTargets,
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch targets',
        error: error.message,
      });
    }
  };
  
  /**
   * POST /api/v1/targets
   * Adds a new target and associates it with the current user.
   */
  const addTarget = async (req, res) => {
    try {
      const { domain } = req.body;
      if (!domain) {
        return res.status(400).json({ error: 'Domain is required' });
      }

      const normalizedDomain = domain.trim().toLowerCase();
  
      // Look up the target by domain (domainOrIP) in a case-insensitive way.
      let target = await Target.findOne({
        domainOrIP: new RegExp(`^${escapeRegExp(normalizedDomain)}$`, 'i')
      });
  
      // If target does not exist, create it.
      if (!target) {
        target = await Target.create({ domainOrIP: normalizedDomain });
      }
  
      // Check if the target is already in the user's targets
      const targetExists = req.user.targets.some(
        (t) => t.toString() === target._id.toString()
      );
  
      if (targetExists) {
        return res.status(409).json({
          error: 'Target already exists for this user. You may want to scan this domain.',
          scanUrl: '/px-admin/scans/new-scan',
        });
      }
  
      // Add the target's ObjectId to the user's targets array and save.
      req.user.targets.push(target._id);
      await User.findByIdAndUpdate(req.user._id, { $set: {targets: req.user.targets}}, {new: true})
  
      res.status(201).json({
        status: 'success',
        data: target,
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: 'Failed to add target',
        error: error.message,
      });
    }
  };
  
  /**
   * DELETE /api/v1/targets/:targetId
   * Removes a target from the authenticated user's targets array.
   */
  const removeTarget = async (req, res) => {
    try {
      const { targetId } = req.params;
      const user = req.user;
  
      // Check if the target exists in the user's targets array.
      if (!user.targets.some((id) => id.toString() === targetId)) {
        return res.status(404).json({ error: 'Target not found in your list.' });
      }
  
      // Remove the target from the array.
      user.targets = user.targets.filter(
        (id) => id.toString() !== targetId
      );
      await user.save();
  
      res.status(200).json({
        status: 'success',
        message: 'Target removed successfully.',
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        message: 'Failed to remove target',
        error: error.message,
      });
    }
  };

/**
 * addNewTarget
 * Checks if a target with the given domainOrIP already exists. If it does,
 * attaches it to req.target. Otherwise, creates a new target and attaches it.
 */
async function addNewTarget(req, res, next) {
  try {
      const { target } = req.body;
      if (!target) {
          return res.status(400).json({ error: 'target is required' });
      }

    const normalizedTarget = target.trim().toLowerCase();

    // Find or create the Target, case-insensitively, so duplicate records do not trigger a 500.
    let existingTarget = await Target.findOne({
      domainOrIP: new RegExp(`^${escapeRegExp(normalizedTarget)}$`, 'i')
    });
      if (!existingTarget) {
      try {
        existingTarget = await Target.create({ domainOrIP: normalizedTarget });
      } catch (createErr) {
        // If another request created the same target at the same time, reuse the existing one.
        if (createErr.code === 11000) {
          existingTarget = await Target.findOne({
            domainOrIP: new RegExp(`^${escapeRegExp(normalizedTarget)}$`, 'i')
          });
        } else {
          throw createErr;
        }
      }
      }

    if (!existingTarget) {
      return res.status(500).json({ error: 'Failed to create or load target.' });
    }

      // Add to user's targets array without duplicates
      await User.findByIdAndUpdate(
          req.user._id,
          { $addToSet: { targets: existingTarget._id } }, // add only if not already present
          { new: true }
      );

      req.target = existingTarget;
      next();
  } catch (err) {
      next(err);
  }
}


module.exports = {
    getTargets,
    addTarget,
    removeTarget,
    addNewTarget
};
